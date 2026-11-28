import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  CalendarRange,
  Droplets,
  Flame,
  MessageSquareQuote,
} from "lucide-react-native";
import { getSymptomDisplay } from "../lib/constants";
import { diffDaysIso, formatFrenchShortDate } from "../lib/cycle";
import { COLORS } from "../theme";
import type { CycleSummary, DailyEntry } from "../types/cycle";

interface HistoryViewProps {
  summary: CycleSummary;
  entries: DailyEntry[];
  todayIso: string;
  onSelectDate: (iso: string) => void;
}

export function HistoryView({
  summary,
  entries,
  todayIso,
  onSelectDate,
}: HistoryViewProps) {
  const recentIntercourseCount = useMemo(
    () =>
      entries.filter(
        (e) =>
          e.had_intercourse &&
          diffDaysIso(e.entry_date, todayIso) >= 0 &&
          diffDaysIso(e.entry_date, todayIso) <= 30
      ).length,
    [entries, todayIso]
  );

  const recentIndications = useMemo(
    () =>
      [...entries]
        .filter((e) => e.symptoms.length > 0 || e.note.trim().length > 0)
        .sort((a, b) => b.entry_date.localeCompare(a.entry_date))
        .slice(0, 6),
    [entries]
  );

  return (
    <View style={{ gap: 16 }}>
      {/* Metrics Row */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>CYCLE MOYEN</Text>
          <Text style={styles.metricValue}>{summary.averageCycleLength} j</Text>
          <Text style={styles.metricSub}>
            {summary.computedCycleCount > 0
              ? `Sur ${summary.computedCycleCount} cycle${summary.computedCycleCount > 1 ? "s" : ""}`
              : "Par défaut"}
          </Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>RÈGLES</Text>
          <Text style={[styles.metricValue, { color: COLORS.coral500 }]}>
            {summary.averagePeriodLength} j
          </Text>
          <Text style={styles.metricSub}>Durée moy.</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>RAPPORTS</Text>
          <View style={styles.flameMetricRow}>
            <Text style={[styles.metricValue, { color: COLORS.flame600 }]}>
              {recentIntercourseCount}
            </Text>
            <Flame size={18} color={COLORS.flame600} fill={COLORS.flame500} />
          </View>
          <Text style={styles.metricSub}>30 derniers j.</Text>
        </View>
      </View>

      {/* Past Cycles */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <CalendarRange size={16} color={COLORS.coral500} />
          <Text style={styles.cardTitle}>Historique des cycles</Text>
        </View>

        {summary.episodes.length === 0 ? (
          <View style={styles.emptyBox}>
            <Droplets size={22} color={COLORS.coral300} />
            <Text style={styles.emptyText}>
              Aucun cycle enregistré pour l&apos;instant.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {summary.episodes.map((ep, idx) => (
              <Pressable
                key={ep.startDate}
                onPress={() => onSelectDate(ep.startDate)}
                style={styles.episodeRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.episodeDate}>
                    {formatFrenchShortDate(ep.startDate)} —{" "}
                    {formatFrenchShortDate(ep.endDate)}
                  </Text>
                  <Text style={styles.episodeSub}>
                    {ep.durationDays}{" "}
                    {ep.durationDays > 1 ? "jours" : "jour"} de règles
                    {idx === 0 ? " · Dernier cycle" : ""}
                  </Text>
                </View>
                <View style={styles.episodeBadge}>
                  <Text style={styles.episodeBadgeText}>
                    {ep.cycleLengthToNext !== null
                      ? `Cycle ${ep.cycleLengthToNext} j`
                      : "En cours"}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Recent Notes */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <MessageSquareQuote size={16} color={COLORS.plum500} />
          <Text style={styles.cardTitle}>Dernières indications</Text>
        </View>

        {recentIndications.length === 0 ? (
          <Text style={styles.emptyText}>
            Aucune note ou symptôme renseigné récemment.
          </Text>
        ) : (
          <View style={{ gap: 8 }}>
            {recentIndications.map((item) => (
              <Pressable
                key={item.entry_date}
                onPress={() => onSelectDate(item.entry_date)}
                style={styles.noteItem}
              >
                <View style={styles.noteItemHeader}>
                  <Text style={styles.noteItemDate}>
                    {formatFrenchShortDate(item.entry_date)}
                  </Text>
                  {item.had_intercourse && (
                    <Flame
                      size={13}
                      color={COLORS.flame600}
                      fill={COLORS.flame500}
                    />
                  )}
                </View>
                {item.symptoms.length > 0 && (
                  <View style={styles.chipsRow}>
                    {item.symptoms.map((s) => {
                      const { label, emoji } = getSymptomDisplay(s);
                      return (
                        <View key={s} style={styles.miniChip}>
                          <Text style={styles.miniChipText}>
                            {emoji} {label}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
                {item.note.trim().length > 0 && (
                  <Text style={styles.noteQuote}>
                    &ldquo;{item.note.trim()}&rdquo;
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  metricsRow: {
    flexDirection: "row",
    gap: 10,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    alignItems: "center",
    gap: 4,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.textMuted,
    letterSpacing: 0.4,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  flameMetricRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metricSub: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  emptyBox: {
    alignItems: "center",
    paddingVertical: 18,
    gap: 6,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  episodeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  episodeDate: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  episodeSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  episodeBadge: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  episodeBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  noteItem: {
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    gap: 6,
  },
  noteItemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  noteItemDate: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  miniChip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  miniChipText: {
    fontSize: 11,
    color: COLORS.textPrimary,
  },
  noteQuote: {
    fontSize: 13,
    fontStyle: "italic",
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
});
