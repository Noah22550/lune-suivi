import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react-native";
import { WEEKDAYS_FR } from "../lib/constants";
import { buildMonthGrid, formatFrenchMonthYear } from "../lib/cycle";
import { COLORS } from "../theme";
import type { DailyEntry, FlowIntensity } from "../types/cycle";

interface CycleCalendarProps {
  year: number;
  monthIndex: number;
  todayIso: string;
  selectedDate: string | null;
  entriesByDate: Record<string, DailyEntry>;
  predictedPeriodDates: Set<string>;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToToday: () => void;
  onSelectDate: (iso: string) => void;
}

function getConfirmedColors(intensity: FlowIntensity | null) {
  switch (intensity) {
    case "light":
      return {
        bg: COLORS.coral100,
        border: COLORS.coral200,
        text: COLORS.coralDarkText,
      };
    case "heavy":
      return {
        bg: COLORS.coral500,
        border: COLORS.coral600,
        text: COLORS.white,
      };
    case "medium":
    default:
      return {
        bg: COLORS.coral300,
        border: "#ea8b89",
        text: COLORS.coralDeepText,
      };
  }
}

export function CycleCalendar({
  year,
  monthIndex,
  todayIso,
  selectedDate,
  entriesByDate,
  predictedPeriodDates,
  onPrevMonth,
  onNextMonth,
  onJumpToToday,
  onSelectDate,
}: CycleCalendarProps) {
  const cells = useMemo(() => buildMonthGrid(year, monthIndex), [year, monthIndex]);
  const monthLabel = useMemo(
    () => formatFrenchMonthYear(year, monthIndex),
    [year, monthIndex]
  );

  const [todayYear, todayMonth] = useMemo(() => {
    const [y, m] = todayIso.split("-").map(Number);
    return [y, m - 1];
  }, [todayIso]);

  const isViewingCurrentMonth = year === todayYear && monthIndex === todayMonth;

  // Split flat cells into weeks of 7 for rock-solid flex alignment across all Android/iOS widths
  const weeks = useMemo(() => {
    const rows = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [cells]);

  return (
    <View style={styles.card}>
      {/* Month Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.monthTitle}>{monthLabel}</Text>
          {!isViewingCurrentMonth && (
            <Pressable onPress={onJumpToToday} style={styles.todayPill}>
              <Text style={styles.todayPillText}>Aujourd&apos;hui</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.navButtons}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onPrevMonth();
            }}
            style={styles.navBtn}
            accessibilityLabel="Mois précédent"
          >
            <ChevronLeft size={18} color={COLORS.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onNextMonth();
            }}
            style={styles.navBtn}
            accessibilityLabel="Mois suivant"
          >
            <ChevronRight size={18} color={COLORS.textPrimary} />
          </Pressable>
        </View>
      </View>

      {/* Weekday Labels */}
      <View style={styles.weekRow}>
        {WEEKDAYS_FR.map((day) => (
          <View key={day} style={styles.weekdayCell}>
            <Text style={styles.weekdayText}>{day}</Text>
          </View>
        ))}
      </View>

      {/* Calendar Rows */}
      <View style={styles.gridWrap}>
        {weeks.map((week, rowIdx) => (
          <View key={rowIdx} style={styles.weekRow}>
            {week.map((cell) => {
              const entry = entriesByDate[cell.iso];
              const isToday = cell.iso === todayIso;
              const isSelected = cell.iso === selectedDate;
              const isConfirmed = Boolean(entry?.is_period);
              const isPredicted =
                !isConfirmed && predictedPeriodDates.has(cell.iso);
              const hasIntercourse = Boolean(entry?.had_intercourse);
              const hasNotesOrSymptoms = Boolean(
                entry &&
                  (entry.symptoms.length > 0 || entry.note.trim().length > 0)
              );
              const isHeavy = isConfirmed && entry?.flow_intensity === "heavy";

              const confirmedStyle = isConfirmed
                ? getConfirmedColors(entry?.flow_intensity ?? "medium")
                : null;

              return (
                <Pressable
                  key={cell.iso}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    onSelectDate(cell.iso);
                  }}
                  style={[
                    styles.dayCell,
                    !cell.inCurrentMonth &&
                      !isConfirmed &&
                      !isPredicted &&
                      styles.dayCellOutside,
                    confirmedStyle && {
                      backgroundColor: confirmedStyle.bg,
                      borderColor: confirmedStyle.border,
                    },
                    isPredicted && styles.dayCellPredicted,
                    !cell.inCurrentMonth && { opacity: 0.5 },
                    isToday && styles.dayCellToday,
                    isSelected && !isToday && styles.dayCellSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNum,
                      !cell.inCurrentMonth &&
                        !isConfirmed &&
                        !isPredicted && { color: COLORS.textMuted },
                      confirmedStyle && {
                        color: confirmedStyle.text,
                        fontWeight: "800",
                      },
                      isPredicted && { color: COLORS.coralDarkText },
                      isToday && { fontWeight: "800" },
                    ]}
                  >
                    {cell.dayNumber}
                  </Text>

                  {/* Bottom indicators: Flame + Symptom/Note Dot */}
                  <View style={styles.indicatorRow}>
                    {hasIntercourse && (
                      <View
                        style={[
                          styles.flameWrap,
                          isConfirmed && styles.flameHalo,
                        ]}
                      >
                        <Flame
                          size={13}
                          color={COLORS.flame600}
                          fill={COLORS.flame500}
                        />
                      </View>
                    )}
                    {hasNotesOrSymptoms && (
                      <View
                        style={[
                          styles.noteDot,
                          isHeavy && { backgroundColor: COLORS.white },
                        ]}
                      />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {/* Legend */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={styles.legendConfirmed} />
          <Text style={styles.legendText}>Règles</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendPredicted} />
          <Text style={styles.legendText}>Prédiction</Text>
        </View>
        <View style={styles.legendItem}>
          <Flame size={13} color={COLORS.flame600} fill={COLORS.flame500} />
          <Text style={styles.legendText}>Rapport</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendDot} />
          <Text style={styles.legendText}>Note</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  monthTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  todayPill: {
    backgroundColor: COLORS.bgSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  todayPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  navButtons: {
    flexDirection: "row",
    gap: 6,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgApp,
    alignItems: "center",
    justifyContent: "center",
  },
  weekRow: {
    flexDirection: "row",
    gap: 5,
  },
  weekdayCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 2,
  },
  weekdayText: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    color: COLORS.textMuted,
  },
  gridWrap: {
    gap: 6,
  },
  dayCell: {
    flex: 1,
    minHeight: 54,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#f0e9e3",
    backgroundColor: COLORS.bgSubtle,
    paddingVertical: 6,
    paddingHorizontal: 2,
    alignItems: "center",
    justifyContent: "space-between",
  },
  dayCellOutside: {
    backgroundColor: "transparent",
    borderColor: "transparent",
  },
  dayCellPredicted: {
    backgroundColor: "#fff3f3",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#e78f93",
  },
  dayCellToday: {
    borderWidth: 2,
    borderColor: COLORS.textPrimary,
  },
  dayCellSelected: {
    borderWidth: 2,
    borderColor: COLORS.coral500,
  },
  dayNum: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  indicatorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    minHeight: 16,
  },
  flameWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  flameHalo: {
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: 999,
    padding: 1.5,
  },
  noteDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.plum500,
  },
  legendRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
    gap: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendConfirmed: {
    width: 13,
    height: 13,
    borderRadius: 4,
    backgroundColor: COLORS.coral300,
  },
  legendPredicted: {
    width: 13,
    height: 13,
    borderRadius: 4,
    backgroundColor: "#fff3f3",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#e78f93",
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.plum500,
  },
  legendText: {
    fontSize: 11,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
});
