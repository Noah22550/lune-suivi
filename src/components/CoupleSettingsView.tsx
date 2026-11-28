import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import {
  Check,
  Copy,
  HeartHandshake,
  KeyRound,
  Link2Off,
  LogOut,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  User,
} from "lucide-react-native";
import { COLORS } from "../theme";
import type {
  CycleSettings,
  CycleSummary,
  InviteCodeInfo,
  UserProfile,
} from "../types/cycle";

interface CoupleSettingsViewProps {
  mode: "api" | "demo";
  apiUrl: string;
  userEmail: string | null;
  profile: UserProfile;
  linkedPartner: UserProfile | null;
  inviteCode: InviteCodeInfo | null;
  settings: CycleSettings;
  summary: CycleSummary;
  onGenerateInviteCode: () => Promise<{ error?: string }>;
  onJoinCode: (code: string) => Promise<{ error?: string }>;
  onUnlinkCouple: () => Promise<{ error?: string }>;
  onSaveSettings: (c: number, p: number) => Promise<{ error?: string }>;
  onUpdateDisplayName: (name: string) => Promise<{ error?: string }>;
  onUpdateApiUrl: (url: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onSignOutAllDevices: () => Promise<void>;
  onResetDemo: () => void;
  onNotify: (msg: string) => void;
}

export function CoupleSettingsView({
  mode,
  apiUrl,
  userEmail,
  profile,
  linkedPartner,
  inviteCode,
  settings,
  summary,
  onGenerateInviteCode,
  onJoinCode,
  onUnlinkCouple,
  onSaveSettings,
  onUpdateDisplayName,
  onUpdateApiUrl,
  onSignOut,
  onSignOutAllDevices,
  onResetDemo,
  onNotify,
}: CoupleSettingsViewProps) {
  const isPrimary = profile.role === "primary";

  const [cycleDraft, setCycleDraft] = useState<number | null>(null);
  const [periodDraft, setPeriodDraft] = useState<number | null>(null);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState(apiUrl);
  const [joinInput, setJoinInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cycleLen = cycleDraft ?? settings.default_cycle_length;
  const periodLen = periodDraft ?? settings.default_period_length;
  const displayName = nameDraft ?? profile.display_name;
  const settingsDirty =
    cycleLen !== settings.default_cycle_length ||
    periodLen !== settings.default_period_length;

  async function handleGenerate() {
    setBusy(true);
    setError(null);
    try {
      const res = await onGenerateInviteCode();
      if (res.error) setError(res.error);
      else onNotify("Code d'invitation généré !");
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy() {
    if (!inviteCode?.code) return;
    await Clipboard.setStringAsync(inviteCode.code);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    setCopied(true);
    onNotify("Code copié !");
    setTimeout(() => setCopied(false), 2000);
  }

  function confirmUnlink() {
    Alert.alert(
      "Délier le couple ?",
      `Confirmez-vous la rupture de liaison avec ${linkedPartner?.display_name ?? "votre partenaire"} ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Oui, délier",
          style: "destructive",
          onPress: async () => {
            const res = await onUnlinkCouple();
            if (res.error) setError(res.error);
            else onNotify("Liaison du couple supprimée.");
          },
        },
      ]
    );
  }

  async function handleJoin() {
    setBusy(true);
    setError(null);
    try {
      const res = await onJoinCode(joinInput);
      if (res.error) setError(res.error);
      else {
        setJoinInput("");
        onNotify("Calendrier lié en temps réel !");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSettings() {
    setBusy(true);
    setError(null);
    try {
      const res = await onSaveSettings(cycleLen, periodLen);
      if (res.error) setError(res.error);
      else {
        setCycleDraft(null);
        setPeriodDraft(null);
        onNotify("Paramètres enregistrés.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveName() {
    if (displayName.trim() === profile.display_name) return;
    setBusy(true);
    try {
      const res = await onUpdateDisplayName(displayName);
      if (res.error) setError(res.error);
      else {
        setNameDraft(null);
        onNotify("Prénom mis à jour.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 16 }}>
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* 1. Couple Pairing */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.coralBadgeIcon}>
            <HeartHandshake size={18} color={COLORS.coral500} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Liaison du couple</Text>
            <Text style={styles.cardSub}>
              Synchronisation privée sécurisée
            </Text>
          </View>
        </View>

        {linkedPartner ? (
          <View style={{ gap: 12 }}>
            <View style={styles.partnerRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {linkedPartner.display_name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.partnerName}>
                  {linkedPartner.display_name}
                </Text>
                <Text style={styles.partnerOnline}>
                  ●{" "}
                  {isPrimary
                    ? "Connecté en lecture seule"
                    : "Calendrier suivi en direct"}
                </Text>
              </View>
              <ShieldCheck size={20} color={COLORS.emerald500} />
            </View>

            <Pressable onPress={confirmUnlink} style={styles.unlinkBtn}>
              <Link2Off size={14} color={COLORS.redText} />
              <Text style={styles.unlinkText}>Délier ce partenaire</Text>
            </Pressable>
          </View>
        ) : isPrimary ? (
          <View style={{ gap: 12 }}>
            <Text style={styles.bodyText}>
              Générez un code d&apos;invitation unique à 6 caractères pour lier
              votre partenaire en lecture seule.
            </Text>

            {inviteCode ? (
              <View style={styles.codeBox}>
                <Text style={styles.codeMeta}>CODE ACTIF (VALABLE 48H)</Text>
                <View style={styles.codeCharsRow}>
                  {inviteCode.code.split("").map((ch, idx) => (
                    <View key={idx} style={styles.codeCharBox}>
                      <Text style={styles.codeCharText}>{ch}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.codeActions}>
                  <Pressable onPress={handleCopy} style={styles.copyBtn}>
                    {copied ? (
                      <Check size={15} color={COLORS.white} />
                    ) : (
                      <Copy size={15} color={COLORS.white} />
                    )}
                    <Text style={styles.copyBtnText}>
                      {copied ? "Copié !" : "Copier"}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleGenerate}
                    disabled={busy}
                    style={styles.regenBtn}
                  >
                    <RefreshCw size={14} color={COLORS.textPrimary} />
                    <Text style={styles.regenText}>Régénérer</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={handleGenerate}
                disabled={busy}
                style={styles.primaryBtn}
              >
                {busy ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <KeyRound size={16} color={COLORS.white} />
                    <Text style={styles.primaryBtnText}>
                      Générer un code d&apos;invitation
                    </Text>
                  </>
                )}
              </Pressable>
            )}
          </View>
        ) : (
          <View style={styles.inlineJoinRow}>
            <TextInput
              value={joinInput}
              onChangeText={(t) =>
                setJoinInput(
                  t.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 6)
                )
              }
              placeholder="K7M9P2"
              placeholderTextColor={COLORS.textMuted}
              maxLength={6}
              autoCapitalize="characters"
              style={styles.inlineJoinInput}
            />
            <Pressable
              onPress={handleJoin}
              disabled={busy || joinInput.length !== 6}
              style={[
                styles.inlineJoinBtn,
                (busy || joinInput.length !== 6) && { opacity: 0.45 },
              ]}
            >
              <Text style={styles.copyBtnText}>Lier</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* 2. Cycle Settings */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.softBadgeIcon}>
            <SlidersHorizontal size={16} color={COLORS.textSecondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Paramètres du cycle</Text>
            <Text style={styles.cardSub}>Base par défaut pour prédictions</Text>
          </View>
        </View>

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingTitle}>Durée du cycle</Text>
            <Text style={styles.settingSub}>Défaut : 28 jours</Text>
          </View>
          {isPrimary ? (
            <View style={styles.stepper}>
              <Pressable
                onPress={() => setCycleDraft(Math.max(18, cycleLen - 1))}
                style={styles.stepBtn}
              >
                <Minus size={15} color={COLORS.textPrimary} />
              </Pressable>
              <Text style={styles.stepVal}>{cycleLen} j</Text>
              <Pressable
                onPress={() => setCycleDraft(Math.min(45, cycleLen + 1))}
                style={styles.stepBtn}
              >
                <Plus size={15} color={COLORS.textPrimary} />
              </Pressable>
            </View>
          ) : (
            <Text style={styles.stepVal}>{settings.default_cycle_length} j</Text>
          )}
        </View>

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingTitle}>Durée des règles</Text>
            <Text style={styles.settingSub}>Défaut : 5 jours</Text>
          </View>
          {isPrimary ? (
            <View style={styles.stepper}>
              <Pressable
                onPress={() => setPeriodDraft(Math.max(2, periodLen - 1))}
                style={styles.stepBtn}
              >
                <Minus size={15} color={COLORS.textPrimary} />
              </Pressable>
              <Text style={styles.stepVal}>{periodLen} j</Text>
              <Pressable
                onPress={() => setPeriodDraft(Math.min(12, periodLen + 1))}
                style={styles.stepBtn}
              >
                <Plus size={15} color={COLORS.textPrimary} />
              </Pressable>
            </View>
          ) : (
            <Text style={styles.stepVal}>
              {settings.default_period_length} j
            </Text>
          )}
        </View>

        {summary.computedCycleCount > 0 && (
          <Text style={styles.autoAvgNote}>
            Moyenne calculée automatiquement sur vos {summary.computedCycleCount}{" "}
            derniers cycles : {summary.averageCycleLength} jours.
          </Text>
        )}

        {isPrimary && settingsDirty && (
          <Pressable
            onPress={handleSaveSettings}
            disabled={busy}
            style={styles.darkBtn}
          >
            <Check size={15} color={COLORS.white} />
            <Text style={styles.copyBtnText}>Enregistrer les paramètres</Text>
          </Pressable>
        )}
      </View>

      {/* 3. Account & Server URL */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.softBadgeIcon}>
            <User size={16} color={COLORS.textSecondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Mon compte</Text>
            <Text style={styles.cardSub}>
              {userEmail ?? "Session locale"} ·{" "}
              {isPrimary ? "Principale" : "Lecture seule"}
            </Text>
          </View>
        </View>

        <View style={styles.inlineJoinRow}>
          <TextInput
            value={displayName}
            onChangeText={setNameDraft}
            maxLength={60}
            style={styles.textInput}
          />
          <Pressable
            onPress={handleSaveName}
            disabled={busy || displayName.trim() === profile.display_name}
            style={[
              styles.softBtn,
              displayName.trim() === profile.display_name && { opacity: 0.45 },
            ]}
          >
            <Text style={styles.regenText}>Enregistrer</Text>
          </Pressable>
        </View>

        {mode === "api" && (
          <View style={{ gap: 6, marginTop: 4 }}>
            <View style={styles.rowGap}>
              <Server size={13} color={COLORS.textSecondary} />
              <Text style={styles.settingSub}>Serveur API connecté</Text>
            </View>
            <View style={styles.inlineJoinRow}>
              <TextInput
                value={urlDraft}
                onChangeText={setUrlDraft}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                style={styles.textInput}
              />
              <Pressable
                onPress={async () => {
                  await onUpdateApiUrl(urlDraft);
                  onNotify("Adresse serveur mise à jour.");
                }}
                style={styles.softBtn}
              >
                <Text style={styles.regenText}>Appliquer</Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.accountActions}>
          {mode === "demo" ? (
            <Pressable
              onPress={() => {
                onResetDemo();
                onNotify("Démo réinitialisée.");
              }}
              style={styles.outlineBtn}
            >
              <RotateCcw size={14} color={COLORS.textSecondary} />
              <Text style={styles.outlineBtnText}>Réinitialiser</Text>
            </Pressable>
          ) : (
            <Pressable onPress={onSignOutAllDevices} style={styles.outlineBtn}>
              <ShieldCheck size={14} color={COLORS.amberText} />
              <Text style={styles.outlineBtnText}>Déconnecter tout</Text>
            </Pressable>
          )}

          <Pressable onPress={onSignOut} style={styles.logoutBtn}>
            <LogOut size={14} color={COLORS.redText} />
            <Text style={styles.logoutText}>
              {mode === "demo" ? "Quitter la démo" : "Se déconnecter"}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rowGap: { flexDirection: "row", alignItems: "center", gap: 6 },
  errorBox: {
    backgroundColor: COLORS.redBg,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    borderRadius: 16,
    padding: 12,
  },
  errorText: { fontSize: 12, color: COLORS.redText },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  coralBadgeIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.coral50,
    alignItems: "center",
    justifyContent: "center",
  },
  softBadgeIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.bgSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  bodyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  partnerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 14,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.coral500,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800",
  },
  partnerName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  partnerOnline: {
    fontSize: 12,
    color: COLORS.emeraldText,
    marginTop: 2,
  },
  unlinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
  },
  unlinkText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.redText,
  },
  codeBox: {
    backgroundColor: COLORS.coral50,
    borderWidth: 1,
    borderColor: COLORS.coral200,
    borderRadius: 18,
    padding: 14,
    alignItems: "center",
    gap: 12,
  },
  codeMeta: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: COLORS.coralDarkText,
  },
  codeCharsRow: {
    flexDirection: "row",
    gap: 6,
  },
  codeCharBox: {
    width: 40,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.coral200,
    alignItems: "center",
    justifyContent: "center",
  },
  codeCharText: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  codeActions: {
    flexDirection: "row",
    gap: 8,
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.coral500,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  copyBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "700",
  },
  regenBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  regenText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.coral500,
    borderRadius: 16,
    paddingVertical: 14,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "700",
  },
  inlineJoinRow: {
    flexDirection: "row",
    gap: 8,
  },
  inlineJoinInput: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 4,
    color: COLORS.textPrimary,
  },
  inlineJoinBtn: {
    backgroundColor: COLORS.coral500,
    borderRadius: 14,
    paddingHorizontal: 18,
    justifyContent: "center",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  settingSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    minWidth: 40,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  autoAvgNote: {
    fontSize: 12,
    color: COLORS.textSecondary,
    backgroundColor: COLORS.bgSubtle,
    borderRadius: 12,
    padding: 10,
  },
  darkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.textPrimary,
    borderRadius: 14,
    paddingVertical: 12,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  softBtn: {
    backgroundColor: COLORS.bgSoft,
    borderRadius: 14,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  accountActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    gap: 8,
  },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  outlineBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.redBg,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.redText,
  },
});
