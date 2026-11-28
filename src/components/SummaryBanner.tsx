import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  CalendarPlus,
  Clock,
  Droplets,
  Flame,
  MessageCircleHeart,
  PencilLine,
} from "lucide-react-native";
import { FLOW_LABELS, getSymptomDisplay } from "../lib/constants";
import { formatFrenchShortDate } from "../lib/cycle";
import { COLORS } from "../theme";
import type { CyclePhaseId, CycleSummary, DailyEntry } from "../types/cycle";

interface SummaryBannerProps {
  summary: CycleSummary;
  todayIso: string;
  todayEntry: DailyEntry | undefined;
  latestNoteEntry: DailyEntry | null;
  isReadOnly: boolean;
  primaryName: string;
  onSelectDate: (iso: string) => void;
}

const PHASE_COLORS: Record<
  CyclePhaseId,
  { bg: string; text: string; dot: string }
> = {
  menstrual: { bg: "#fde2e1", text: "#9c2a37", dot: "#df5a64" },
  follicular: { bg: "#ebf5f0", text: "#266349", dot: "#3b9670" },
  ovulatory: { bg: "#fef3df", text: "#925811", dot: "#e59a28" },
  luteal: { bg: "#f3ebf6", text: "#633d68", dot: "#8a5a8c" },
  unknown: { bg: "#f4efea", text: "#6e6460", dot: "#9a8f8a" },
};

function getCountdownCopy(summary: CycleSummary) {
  if (!summary.hasData || summary.daysUntilNextPeriod === null) {
    return {
      headline: "Prédictions en attente",
      subline: `Base par défaut : ${summary.averageCycleLength} j · règles ${summary.averagePeriodLength} j`,
      accent: "neutral" as const,
    };
  }
  const days = summary.daysUntilNextPeriod;
  const dateLabel = summary.nextPeriodStart
    ? formatFrenchShortDate(summary.nextPeriodStart)
    : "";

  if (summary.isCurrentlyOnPeriod && summary.currentPeriodDay) {
    return {
      headline: `Règles en cours · Jour ${summary.currentPeriodDay}`,
      subline: `Prochain cycle estimé dans ${Math.max(days, 1)} j (${dateLabel})`,
      accent: "coral" as const,
    };
  }
  if (days > 1) {
    return {
      headline: `Prochaines règles dans ${days} jours`,
      subline: `Estimées autour du ${dateLabel} (moy. ${summary.averageCycleLength} j)`,
      accent: days <= 4 ? ("coral" as const) : ("neutral" as const),
    };
  }
  if (days === 1) {
    return {
      headline: "Prochaines règles demain",
      subline: `Estimées le ${dateLabel}`,
      accent: "coral" as const,
    };
  }
  if (days === 0) {
    return {
      headline: "Règles attendues aujourd'hui",
      subline: `Moyenne de ${summary.averageCycleLength} jours`,
      accent: "coral" as const,
    };
  }
  const late = Math.abs(days);
  return {
    headline: `Retard estimé de ${late} ${late > 1 ? "jours" : "jour"}`,
    subline: `Prévues initialement le ${dateLabel}`,
    accent: "amber" as const,
  };
}

export function SummaryBanner({
  summary,
  todayIso,
  todayEntry,
  latestNoteEntry,
  isReadOnly,
  primaryName,
  onSelectDate,
}: SummaryBannerProps) {
  const phaseStyle = PHASE_COLORS[summary.phase];
  const countdown = getCountdownCopy(summary);

  const progressPct =
    summary.currentCycleDay && summary.averageCycleLength > 0
      ? Math.min(
          97,
          Math.max(
            4,
            Math.round((summary.currentCycleDay / summary.averageCycleLength) * 100)
          )
        )
      : 0;
  const periodBarPct = Math.min(
    40,
    Math.round((summary.averagePeriodLength / summary.averageCycleLength) * 100)
  );
  const ovulationPosPct = Math.min(
    88,
    Math.max(
      periodBarPct + 6,
      Math.round((summary.estimatedOvulationDay / summary.averageCycleLength) * 100)
    )
  );

  const hasToday = Boolean(
    todayEntry &&
      (todayEntry.is_period ||
        todayEntry.had_intercourse ||
        todayEntry.symptoms.length > 0 ||
        todayEntry.note.trim().length > 0)
  );
  const displayEntry = hasToday ? todayEntry : latestNoteEntry;

  return (
    <View style={styles.card}>
      {/* Upper Cycle Status */}
      <View style={styles.topSection}>
        <View style={styles.topHeaderRow}>
          <View style={styles.flex}>
            <View style={styles.badgeRow}>
              <View
                style={[styles.phasePill, { backgroundColor: phaseStyle.bg }]}
              >
                <View
                  style={[styles.phaseDot, { backgroundColor: phaseStyle.dot }]}
                />
                <Text style={[styles.phaseText, { color: phaseStyle.text }]}>
                  {summary.phaseLabel}
                </Text>
              </View>
              {summary.computedCycleCount > 0 && (
                <Text style={styles.avgMeta}>
                  Moy. {summary.averageCycleLength} j
                </Text>
              )}
            </View>

            {summary.hasData && summary.currentCycleDay !== null ? (
              <View style={styles.dayRow}>
                <Text style={styles.dayNumber}>
                  Jour {summary.currentCycleDay}
                </Text>
                <Text style={styles.daySubtitle}>
                  du cycle{isReadOnly ? ` de ${primaryName}` : ""}
                </Text>
              </View>
            ) : (
              <Text style={styles.welcomeTitle}>
                {isReadOnly
                  ? `En attente de ${primaryName}`
                  : "Ajoutez vos règles"}
              </Text>
            )}
          </View>

          {!isReadOnly && (
            <Pressable
              onPress={() => onSelectDate(todayIso)}
              style={styles.quickBtn}
            >
              {hasToday ? (
                <PencilLine size={14} color={COLORS.white} />
              ) : (
                <CalendarPlus size={14} color={COLORS.white} />
              )}
              <Text style={styles.quickBtnText}>Aujourd&apos;hui</Text>
            </Pressable>
          )}
        </View>

        {/* Countdown Box */}
        <View
          style={[
            styles.countdownBox,
            countdown.accent === "coral" && styles.countdownCoral,
            countdown.accent === "amber" && styles.countdownAmber,
          ]}
        >
          <View
            style={[
              styles.countdownIcon,
              countdown.accent === "coral" && {
                backgroundColor: COLORS.coral100,
              },
              countdown.accent === "amber" && { backgroundColor: "#fcebd0" },
            ]}
          >
            {summary.isCurrentlyOnPeriod ? (
              <Droplets size={16} color={COLORS.coral500} />
            ) : (
              <Clock
                size={16}
                color={
                  countdown.accent === "coral"
                    ? COLORS.coral500
                    : countdown.accent === "amber"
                      ? "#c7771a"
                      : COLORS.textSecondary
                }
              />
            )}
          </View>
          <View style={styles.flex}>
            <Text
              style={[
                styles.countdownHeadline,
                countdown.accent === "coral" && { color: COLORS.coralDarkText },
                countdown.accent === "amber" && { color: COLORS.amberText },
              ]}
            >
              {countdown.headline}
            </Text>
            <Text style={styles.countdownSubline}>{countdown.subline}</Text>
          </View>
        </View>

        {/* Progress Bar */}
        {summary.hasData && summary.currentCycleDay !== null && (
          <View style={styles.barWrap}>
            <View style={styles.barTrack}>
              <View
                style={[styles.barPeriodZone, { width: `${periodBarPct}%` }]}
              />
              <View
                style={[styles.barOvulation, { left: `${ovulationPosPct}%` }]}
              />
              <View style={[styles.barMarker, { left: `${progressPct}%` }]} />
            </View>
            <View style={styles.barLabels}>
              <Text style={styles.barLabelText}>J1 · Règles</Text>
              <Text style={styles.barLabelText}>
                Ovulation ~J{summary.estimatedOvulationDay}
              </Text>
              <Text style={styles.barLabelText}>
                J{summary.averageCycleLength}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Bottom Indications Area */}
      <View style={styles.bottomSection}>
        <View style={styles.indicationsHeader}>
          <View style={styles.rowGap}>
            <MessageCircleHeart size={14} color={COLORS.coral500} />
            <Text style={styles.indicationsTitle}>
              {hasToday
                ? "INDICATIONS DU JOUR"
                : displayEntry
                  ? `DERNIÈRE INDICATION (${formatFrenchShortDate(displayEntry.entry_date).toUpperCase()})`
                  : "INDICATIONS DU JOUR"}
            </Text>
          </View>
          <Pressable
            onPress={() =>
              onSelectDate(
                hasToday
                  ? todayIso
                  : displayEntry
                    ? displayEntry.entry_date
                    : todayIso
              )
            }
          >
            <Text style={styles.openLink}>
              {isReadOnly ? "Détail" : "Ouvrir"}
            </Text>
          </Pressable>
        </View>

        {displayEntry ? (
          <View style={{ gap: 10 }}>
            <View style={styles.chipsWrap}>
              {displayEntry.is_period && (
                <View style={styles.periodChip}>
                  <Droplets size={12} color={COLORS.coralDarkText} />
                  <Text style={styles.periodChipText}>
                    {displayEntry.flow_intensity
                      ? FLOW_LABELS[displayEntry.flow_intensity]
                      : "Règles"}
                  </Text>
                </View>
              )}
              {displayEntry.had_intercourse && (
                <View style={styles.flameChip}>
                  <Flame
                    size={12}
                    color={COLORS.flame600}
                    fill={COLORS.flame500}
                  />
                  <Text style={styles.flameChipText}>Rapport</Text>
                </View>
              )}
              {displayEntry.symptoms.map((sym) => {
                const { label, emoji } = getSymptomDisplay(sym);
                return (
                  <View key={sym} style={styles.symptomChip}>
                    <Text style={styles.symptomChipText}>
                      {emoji} {label}
                    </Text>
                  </View>
                );
              })}
            </View>

            {displayEntry.note.trim().length > 0 && (
              <View style={styles.noteBox}>
                <Text style={styles.noteText}>
                  &ldquo;{displayEntry.note.trim()}&rdquo;
                </Text>
              </View>
            )}
          </View>
        ) : (
          <Text style={styles.emptyIndications}>
            {isReadOnly
              ? `Aucune indication ajoutée par ${primaryName} aujourd'hui.`
              : "Aucune indication enregistrée aujourd'hui."}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 6 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  topSection: {
    padding: 18,
    gap: 14,
  },
  topHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  phasePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  phaseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  phaseText: {
    fontSize: 12,
    fontWeight: "700",
  },
  avgMeta: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  dayRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    marginTop: 6,
  },
  dayNumber: {
    fontSize: 30,
    fontWeight: "800",
    color: COLORS.textPrimary,
    letterSpacing: -0.6,
  },
  daySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  quickBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.coral500,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
  },
  quickBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
  },
  countdownBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 12,
  },
  countdownCoral: {
    backgroundColor: COLORS.coral50,
    borderColor: COLORS.coral200,
  },
  countdownAmber: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
  },
  countdownIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  countdownHeadline: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  countdownSubline: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  barWrap: {
    gap: 6,
  },
  barTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: "#f0e9e3",
    position: "relative",
    justifyContent: "center",
  },
  barPeriodZone: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 999,
    backgroundColor: "#f3a19f",
    opacity: 0.75,
  },
  barOvulation: {
    position: "absolute",
    width: 12,
    height: 10,
    marginLeft: -6,
    borderRadius: 999,
    backgroundColor: "#f2be63",
  },
  barMarker: {
    position: "absolute",
    width: 14,
    height: 14,
    marginLeft: -7,
    borderRadius: 7,
    backgroundColor: COLORS.textPrimary,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  barLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  barLabelText: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  bottomSection: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bgSubtle,
    padding: 16,
    gap: 10,
  },
  indicationsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  indicationsTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    color: COLORS.textSecondary,
  },
  openLink: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.coral500,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  periodChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.coral100,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  periodChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.coralDarkText,
  },
  flameChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.flameBg,
    borderWidth: 1,
    borderColor: COLORS.flameBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  flameChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.flameText,
  },
  symptomChip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  symptomChipText: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textPrimary,
  },
  noteBox: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
  },
  noteText: {
    fontSize: 13,
    fontStyle: "italic",
    color: COLORS.textPrimary,
    lineHeight: 19,
  },
  emptyIndications: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
});
