import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";
import {
  CalendarDays,
  CalendarHeart,
  CheckCircle2,
  Eye,
  HeartHandshake,
  History,
  Moon,
  Wifi,
  WifiOff,
} from "lucide-react-native";
import { AuthScreen } from "./src/components/AuthScreen";
import { CoupleSettingsView } from "./src/components/CoupleSettingsView";
import { CycleCalendar } from "./src/components/CycleCalendar";
import { DayDetailModal } from "./src/components/DayDetailModal";
import { HistoryView } from "./src/components/HistoryView";
import { PartnerPairingView } from "./src/components/PartnerPairingView";
import { SummaryBanner } from "./src/components/SummaryBanner";
import { useMobileCycleApp } from "./src/hooks/useMobileCycleApp";
import {
  calculateCycleSummary,
  getCycleDayForDate,
  getTodayIso,
} from "./src/lib/cycle";
import { COLORS } from "./src/theme";
import type { DailyEntryDraft } from "./src/types/cycle";

type TabId = "calendar" | "history" | "couple";

function LuneMobileContent() {
  const app = useMobileCycleApp();
  const todayIso = useMemo(() => getTodayIso(), []);
  const [todayYear, todayMonth] = useMemo(() => {
    const [y, m] = todayIso.split("-").map(Number);
    return [y, m - 1];
  }, [todayIso]);

  const [activeTab, setActiveTab] = useState<TabId>("calendar");
  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2600);
  }, []);

  const summary = useMemo(
    () => calculateCycleSummary(app.entries, app.settings, todayIso),
    [app.entries, app.settings, todayIso]
  );

  const todayEntry = app.entriesByDate[todayIso];
  const latestNoteEntry = useMemo(() => {
    const list = app.entries
      .filter(
        (e) =>
          e.entry_date <= todayIso &&
          (e.symptoms.length > 0 || e.note.trim().length > 0)
      )
      .sort((a, b) => b.entry_date.localeCompare(a.entry_date));
    return list[0] ?? null;
  }, [app.entries, todayIso]);

  const selectedEntry = selectedDate ? app.entriesByDate[selectedDate] : undefined;
  const selectedCycleDay = selectedDate
    ? getCycleDayForDate(selectedDate, summary.episodes)
    : null;

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  async function handleSaveEntry(draft: DailyEntryDraft) {
    const res = await app.saveEntry(draft);
    if (!res.error) showToast("Journée enregistrée et synchronisée.");
    return res;
  }

  async function handleDeleteEntry(entryDate: string) {
    const res = await app.deleteEntry(entryDate);
    if (!res.error) showToast("Entrée effacée.");
    return res;
  }

  if (app.isLoading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={COLORS.coral500} />
        <Text style={styles.loadingText}>Chargement de Lune…</Text>
      </SafeAreaView>
    );
  }

  if (!app.profile) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar style="dark" />
        <AuthScreen
          serverOnline={app.serverOnline}
          serverError={app.serverError}
          onRetryConnection={app.refreshData}
          onSignIn={app.signIn}
          onSignUp={app.signUp}
          onForgotPassword={app.requestPasswordReset}
          onResendVerification={app.resendVerification}
          onEnterDemo={app.enterDemoMode}
        />
      </SafeAreaView>
    );
  }

  const isPartnerUnlinked = app.profile.role === "partner" && !app.couple;
  const primaryName =
    app.profile.role === "primary"
      ? app.profile.display_name
      : (app.linkedPartner?.display_name ?? "votre partenaire");

  const tabs: { id: TabId; label: string; icon: typeof CalendarDays }[] = [
    { id: "calendar", label: "Calendrier", icon: CalendarDays },
    { id: "history", label: "Historique", icon: History },
    { id: "couple", label: "Couple", icon: HeartHandshake },
  ];

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <StatusBar style="dark" />

      {/* Demo Switcher Ribbon */}
      {app.mode === "demo" && (
        <View style={styles.demoBar}>
          <Text style={styles.demoBarLabel}>Mode Démo</Text>
          <View style={styles.demoSwitchGroup}>
            <Pressable
              onPress={() => app.switchDemoRole("primary")}
              style={[
                styles.demoSwitchBtn,
                app.profile.role === "primary" && {
                  backgroundColor: COLORS.coral500,
                },
              ]}
            >
              <CalendarHeart size={12} color={COLORS.white} />
              <Text style={styles.demoSwitchText}>Copine</Text>
            </Pressable>
            <Pressable
              onPress={() => app.switchDemoRole("partner")}
              style={[
                styles.demoSwitchBtn,
                app.profile.role === "partner" && {
                  backgroundColor: COLORS.white,
                },
              ]}
            >
              <Eye
                size={12}
                color={
                  app.profile.role === "partner"
                    ? COLORS.textPrimary
                    : COLORS.white
                }
              />
              <Text
                style={[
                  styles.demoSwitchText,
                  app.profile.role === "partner" && {
                    color: COLORS.textPrimary,
                  },
                ]}
              >
                Copain
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Top Header */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Moon size={18} color={COLORS.white} />
          </View>
          <View>
            <View style={styles.brandTitleRow}>
              <Text style={styles.brandTitle}>Lune</Text>
              {app.isReadOnly && (
                <View style={styles.roPill}>
                  <Eye size={10} color={COLORS.textSecondary} />
                  <Text style={styles.roPillText}>Lecture seule</Text>
                </View>
              )}
            </View>
            <Text style={styles.coupleSub}>
              {app.linkedPartner
                ? `${app.profile.display_name} & ${app.linkedPartner.display_name}`
                : app.profile.display_name}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.syncPill,
            app.syncStatus === "connected"
              ? styles.syncOnline
              : styles.syncOffline,
          ]}
        >
          {app.syncStatus === "connected" ? (
            <>
              <Wifi size={12} color={COLORS.emeraldText} />
              <Text style={styles.syncOnlineText}>En direct</Text>
            </>
          ) : (
            <>
              <WifiOff size={12} color={COLORS.amberText} />
              <Text style={styles.syncOfflineText}>Hors ligne</Text>
            </>
          )}
        </View>
      </View>

      {/* Main Scrollable Area */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={app.isRefreshing}
            onRefresh={app.refreshData}
            tintColor={COLORS.coral500}
          />
        }
      >
        {activeTab === "couple" ? (
          <CoupleSettingsView
            mode={app.mode}
            apiUrl={app.apiUrl}
            userEmail={app.userEmail}
            profile={app.profile}
            linkedPartner={app.linkedPartner}
            inviteCode={app.inviteCode}
            settings={app.settings}
            summary={summary}
            onGenerateInviteCode={app.generateInviteCode}
            onJoinCode={app.joinCoupleByCode}
            onUnlinkCouple={app.unlinkCouple}
            onSaveSettings={app.saveSettings}
            onUpdateDisplayName={app.updateDisplayName}
            onUpdateApiUrl={app.updateApiUrl}
            onSignOut={async () => {
              await app.signOut();
              setActiveTab("calendar");
              setSelectedDate(null);
            }}
            onSignOutAllDevices={async () => {
              await app.signOutAllDevices();
              setActiveTab("calendar");
              setSelectedDate(null);
            }}
            onResetDemo={app.resetDemoData}
            onNotify={showToast}
          />
        ) : isPartnerUnlinked ? (
          <PartnerPairingView
            partnerDisplayName={app.profile.display_name}
            onJoinCode={async (code) => {
              const res = await app.joinCoupleByCode(code);
              if (!res.error) showToast("Calendrier lié en temps réel !");
              return res;
            }}
          />
        ) : activeTab === "history" ? (
          <HistoryView
            summary={summary}
            entries={app.entries}
            todayIso={todayIso}
            onSelectDate={(iso) => {
              const [y, m] = iso.split("-").map(Number);
              setViewYear(y);
              setViewMonth(m - 1);
              setSelectedDate(iso);
            }}
          />
        ) : (
          <View style={{ gap: 16 }}>
            <SummaryBanner
              summary={summary}
              todayIso={todayIso}
              todayEntry={todayEntry}
              latestNoteEntry={latestNoteEntry}
              isReadOnly={app.isReadOnly}
              primaryName={primaryName}
              onSelectDate={setSelectedDate}
            />

            <CycleCalendar
              year={viewYear}
              monthIndex={viewMonth}
              todayIso={todayIso}
              selectedDate={selectedDate}
              entriesByDate={app.entriesByDate}
              predictedPeriodDates={summary.predictedPeriodDates}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onJumpToToday={() => {
                setViewYear(todayYear);
                setViewMonth(todayMonth);
              }}
              onSelectDate={setSelectedDate}
            />
          </View>
        )}
      </ScrollView>

      {/* Bottom Tab Bar */}
      <SafeAreaView edges={["bottom"]} style={styles.bottomBarSafe}>
        <View style={styles.bottomBar}>
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                style={styles.tabItem}
              >
                <View
                  style={[
                    styles.tabIconPill,
                    active && { backgroundColor: COLORS.coral50 },
                  ]}
                >
                  <Icon
                    size={20}
                    color={active ? COLORS.coral500 : COLORS.textMuted}
                  />
                </View>
                <Text
                  style={[
                    styles.tabLabel,
                    active && { color: COLORS.coral500 },
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>

      {/* Day Detail Bottom Sheet */}
      {selectedDate && (
        <DayDetailModal
          key={`${selectedDate}-${selectedEntry?.updated_at ?? "empty"}-${app.isReadOnly ? "ro" : "rw"}`}
          dateIso={selectedDate}
          entry={selectedEntry}
          isPredictedPeriod={summary.predictedPeriodDates.has(selectedDate)}
          cycleDayNumber={selectedCycleDay}
          isReadOnly={app.isReadOnly}
          primaryName={primaryName}
          onClose={() => setSelectedDate(null)}
          onSave={handleSaveEntry}
          onDelete={handleDeleteEntry}
        />
      )}

      {/* Toast */}
      {toast && (
        <View style={styles.toast}>
          <CheckCircle2 size={15} color="#34d399" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LuneMobileContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  demoBar: {
    backgroundColor: COLORS.textPrimary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  demoBarLabel: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    fontWeight: "600",
  },
  demoSwitchGroup: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 10,
    padding: 2,
    gap: 2,
  },
  demoSwitchBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  demoSwitchText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "700",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.bgApp,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.coral500,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  brandTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  roPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.bgSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  roPillText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  coupleSub: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  syncPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  syncOnline: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
  },
  syncOffline: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
  },
  syncOnlineText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.emeraldText,
  },
  syncOfflineText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.amberText,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  bottomBarSafe: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bottomBar: {
    flexDirection: "row",
    paddingTop: 8,
    paddingBottom: 6,
    paddingHorizontal: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  tabIconPill: {
    paddingHorizontal: 18,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMuted,
  },
  toast: {
    position: "absolute",
    bottom: 92,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.textPrimary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
  },
});
