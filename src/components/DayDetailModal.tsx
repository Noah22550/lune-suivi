import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import {
  Check,
  Droplet,
  Droplets,
  Eye,
  Flame,
  MessageSquareQuote,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react-native";
import {
  FLOW_LABELS,
  FLOW_OPTIONS,
  getSymptomDisplay,
  SYMPTOM_OPTIONS,
} from "../lib/constants";
import { formatFrenchLongDate } from "../lib/cycle";
import { COLORS } from "../theme";
import type { DailyEntry, DailyEntryDraft, FlowIntensity } from "../types/cycle";

interface DayDetailModalProps {
  dateIso: string;
  entry: DailyEntry | undefined;
  isPredictedPeriod: boolean;
  cycleDayNumber: number | null;
  isReadOnly: boolean;
  primaryName: string;
  onClose: () => void;
  onSave: (draft: DailyEntryDraft) => Promise<{ error?: string }>;
  onDelete: (entryDate: string) => Promise<{ error?: string }>;
}

export function DayDetailModal({
  dateIso,
  entry,
  isPredictedPeriod,
  cycleDayNumber,
  isReadOnly,
  primaryName,
  onClose,
  onSave,
  onDelete,
}: DayDetailModalProps) {
  const [isPeriod, setIsPeriod] = useState(() => Boolean(entry?.is_period));
  const [flowIntensity, setFlowIntensity] = useState<FlowIntensity>(
    () => entry?.flow_intensity ?? "medium"
  );
  const [hadIntercourse, setHadIntercourse] = useState(() =>
    Boolean(entry?.had_intercourse)
  );
  const [intercourseProtected, setIntercourseProtected] = useState<
    boolean | null
  >(() => entry?.intercourse_protected ?? null);
  const [symptoms, setSymptoms] = useState<string[]>(
    () => entry?.symptoms ?? []
  );
  const [note, setNote] = useState(() => entry?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formattedDate = formatFrenchLongDate(dateIso);
  const hasReadOnlyContent = Boolean(
    entry &&
      (entry.is_period ||
        entry.had_intercourse ||
        entry.symptoms.length > 0 ||
        entry.note.trim().length > 0)
  );

  function toggleSymptom(id: string) {
    Haptics.selectionAsync().catch(() => {});
    setSymptoms((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await onSave({
        entry_date: dateIso,
        is_period: isPeriod,
        flow_intensity: isPeriod ? flowIntensity : null,
        had_intercourse: hadIntercourse,
        intercourse_protected: hadIntercourse ? intercourseProtected : null,
        symptoms,
        note,
      });
      if (res.error) {
        setError(res.error);
      } else {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      const res = await onDelete(dateIso);
      if (res.error) setError(res.error);
      else onClose();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.backdropWrap}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={styles.sheet}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.flex}>
              <View style={styles.badgesRow}>
                {cycleDayNumber !== null && cycleDayNumber > 0 && (
                  <View style={styles.badgeNeutral}>
                    <Text style={styles.badgeNeutralText}>
                      Jour {cycleDayNumber}
                    </Text>
                  </View>
                )}
                {isPredictedPeriod && !entry?.is_period && (
                  <View style={styles.badgePredicted}>
                    <Text style={styles.badgePredictedText}>
                      Règles estimées
                    </Text>
                  </View>
                )}
                {isReadOnly && (
                  <View style={styles.badgeNeutral}>
                    <Eye size={11} color={COLORS.textSecondary} />
                    <Text style={styles.badgeNeutralText}>Lecture seule</Text>
                  </View>
                )}
              </View>
              <Text style={styles.dateTitle}>{formattedDate}</Text>
            </View>

            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {isReadOnly ? (
              /* ================= READ-ONLY (PARTNER / COPAIN) ================= */
              <View style={{ gap: 14 }}>
                {entry?.is_period ? (
                  <View style={styles.roPeriodCard}>
                    <View style={styles.roPeriodIcon}>
                      <Droplets size={20} color={COLORS.white} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.roPeriodTitle}>
                        Jour de règles confirmé
                      </Text>
                      <Text style={styles.roPeriodSub}>
                        {entry.flow_intensity
                          ? FLOW_LABELS[entry.flow_intensity]
                          : "Flux moyen"}
                      </Text>
                    </View>
                  </View>
                ) : isPredictedPeriod ? (
                  <View style={styles.roPredictedCard}>
                    <View style={styles.roPredictedIcon}>
                      <Droplet size={20} color={COLORS.coral500} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.roPeriodTitle}>
                        Règles estimées ce jour
                      </Text>
                      <Text style={styles.roSubMuted}>
                        Prédiction calculée sur les cycles précédents.
                      </Text>
                    </View>
                  </View>
                ) : null}

                {entry?.had_intercourse && (
                  <View style={styles.roFlameCard}>
                    <View style={styles.roFlameIcon}>
                      <Flame size={20} color={COLORS.white} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.roFlameTitle}>
                        Rapport enregistré
                      </Text>
                      <Text style={styles.roFlameSub}>
                        {entry.intercourse_protected === true
                          ? "Rapport protégé"
                          : entry.intercourse_protected === false
                            ? "Rapport non protégé"
                            : "Aucune précision sur la protection"}
                      </Text>
                    </View>
                    {entry.intercourse_protected !== null && (
                      <View
                        style={[
                          styles.protBadge,
                          entry.intercourse_protected
                            ? { backgroundColor: COLORS.emeraldBg }
                            : { backgroundColor: COLORS.amberBg },
                        ]}
                      >
                        {entry.intercourse_protected ? (
                          <Shield size={12} color={COLORS.emeraldText} />
                        ) : (
                          <ShieldAlert size={12} color={COLORS.amberText} />
                        )}
                        <Text
                          style={[
                            styles.protBadgeText,
                            {
                              color: entry.intercourse_protected
                                ? COLORS.emeraldText
                                : COLORS.amberText,
                            },
                          ]}
                        >
                          {entry.intercourse_protected
                            ? "Protégé"
                            : "Non protégé"}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {entry && entry.symptoms.length > 0 && (
                  <View style={{ gap: 8 }}>
                    <Text style={styles.sectionUpper}>
                      Symptômes &amp; ressenti
                    </Text>
                    <View style={styles.tagsWrap}>
                      {entry.symptoms.map((sym) => {
                        const { label, emoji } = getSymptomDisplay(sym);
                        return (
                          <View key={sym} style={styles.roSymptomChip}>
                            <Text style={styles.roSymptomText}>
                              {emoji} {label}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {entry && entry.note.trim().length > 0 && (
                  <View style={{ gap: 8 }}>
                    <View style={styles.rowGap}>
                      <MessageSquareQuote size={14} color={COLORS.plum500} />
                      <Text style={styles.sectionUpper}>
                        Note de {primaryName}
                      </Text>
                    </View>
                    <View style={styles.roNoteCard}>
                      <Text style={styles.roNoteText}>{entry.note.trim()}</Text>
                    </View>
                  </View>
                )}

                {!hasReadOnlyContent && !isPredictedPeriod && (
                  <View style={styles.roEmptyBox}>
                    <Sparkles size={22} color={COLORS.textMuted} />
                    <Text style={styles.roEmptyTitle}>
                      Aucune indication ce jour-là
                    </Text>
                    <Text style={styles.roSubMuted}>
                      {primaryName} n&apos;a rien renseigné pour cette date.
                    </Text>
                  </View>
                )}
              </View>
            ) : (
              /* ================= EDIT VIEW (PRIMARY / COPINE) ================= */
              <View style={{ gap: 16 }}>
                {/* 1. Period switch + intensity */}
                <View style={styles.toggleCard}>
                  <View style={styles.toggleRow}>
                    <View
                      style={[
                        styles.toggleIcon,
                        isPeriod && { backgroundColor: COLORS.coral500 },
                      ]}
                    >
                      <Droplets
                        size={19}
                        color={isPeriod ? COLORS.white : COLORS.textMuted}
                      />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.toggleTitle}>Jour de règles</Text>
                      <Text style={styles.toggleSub}>
                        Affiché en corail sur le calendrier
                      </Text>
                    </View>
                    <Switch
                      value={isPeriod}
                      onValueChange={(v) => {
                        Haptics.selectionAsync().catch(() => {});
                        setIsPeriod(v);
                      }}
                      trackColor={{
                        false: "#dcd3cc",
                        true: COLORS.coral500,
                      }}
                      thumbColor={COLORS.white}
                    />
                  </View>

                  {isPeriod && (
                    <View style={styles.subSection}>
                      <Text style={styles.subLabel}>Intensité du flux</Text>
                      <View style={styles.threeColRow}>
                        {FLOW_OPTIONS.map((opt) => {
                          const active = flowIntensity === opt.value;
                          return (
                            <Pressable
                              key={opt.value}
                              onPress={() => {
                                Haptics.selectionAsync().catch(() => {});
                                setFlowIntensity(opt.value);
                              }}
                              style={[
                                styles.intensityBtn,
                                active && styles.intensityBtnActive,
                              ]}
                            >
                              <View style={styles.dropsRow}>
                                {Array.from({ length: opt.drops }).map(
                                  (_, i) => (
                                    <Droplet
                                      key={i}
                                      size={13}
                                      color={
                                        active
                                          ? COLORS.coral500
                                          : COLORS.textMuted
                                      }
                                      fill={
                                        active
                                          ? COLORS.coral500
                                          : COLORS.borderStrong
                                      }
                                    />
                                  )
                                )}
                              </View>
                              <Text
                                style={[
                                  styles.intensityText,
                                  active && { color: COLORS.coralDarkText },
                                ]}
                              >
                                {opt.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  )}
                </View>

                {/* 2. Intercourse switch + protection */}
                <View style={styles.toggleCard}>
                  <View style={styles.toggleRow}>
                    <View
                      style={[
                        styles.toggleIcon,
                        hadIntercourse && { backgroundColor: COLORS.flame500 },
                      ]}
                    >
                      <Flame
                        size={19}
                        color={hadIntercourse ? COLORS.white : COLORS.textMuted}
                      />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.toggleTitle}>Rapport</Text>
                      <Text style={styles.toggleSub}>
                        Affiche l&apos;icône flamme sur ce jour
                      </Text>
                    </View>
                    <Switch
                      value={hadIntercourse}
                      onValueChange={(v) => {
                        Haptics.selectionAsync().catch(() => {});
                        setHadIntercourse(v);
                      }}
                      trackColor={{
                        false: "#dcd3cc",
                        true: COLORS.flame500,
                      }}
                      thumbColor={COLORS.white}
                    />
                  </View>

                  {hadIntercourse && (
                    <View style={styles.subSection}>
                      <Text style={styles.subLabel}>
                        Protection (facultatif)
                      </Text>
                      <View style={styles.threeColRow}>
                        {(
                          [
                            { value: null, label: "Non précisé" },
                            { value: true, label: "Protégé" },
                            { value: false, label: "Non protégé" },
                          ] as const
                        ).map((opt) => {
                          const active = intercourseProtected === opt.value;
                          return (
                            <Pressable
                              key={String(opt.value)}
                              onPress={() => {
                                Haptics.selectionAsync().catch(() => {});
                                setIntercourseProtected(opt.value);
                              }}
                              style={[
                                styles.protBtn,
                                active && styles.protBtnActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.protBtnText,
                                  active && { color: COLORS.flameText },
                                ]}
                              >
                                {opt.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  )}
                </View>

                {/* 3. Symptoms tags */}
                <View style={{ gap: 10 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.sectionUpper}>
                      Indications &amp; symptômes
                    </Text>
                    {symptoms.length > 0 && (
                      <Text style={styles.countText}>
                        {symptoms.length} sélectionné
                        {symptoms.length > 1 ? "s" : ""}
                      </Text>
                    )}
                  </View>
                  <View style={styles.tagsWrap}>
                    {SYMPTOM_OPTIONS.map((opt) => {
                      const selected = symptoms.includes(opt.id);
                      return (
                        <Pressable
                          key={opt.id}
                          onPress={() => toggleSymptom(opt.id)}
                          style={[
                            styles.tagChip,
                            selected && styles.tagChipSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.tagText,
                              selected && styles.tagTextSelected,
                            ]}
                          >
                            {opt.emoji} {opt.label}
                          </Text>
                          {selected && (
                            <Check size={12} color={COLORS.plum500} />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* 4. Free note */}
                <View style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.sectionUpper}>Note libre</Text>
                    <Text style={styles.charCount}>{note.length}/1000</Text>
                  </View>
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    multiline
                    numberOfLines={3}
                    maxLength={1000}
                    textAlignVertical="top"
                    placeholder="Ex : Mal au ventre aujourd'hui, besoin de calme..."
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.noteInput}
                  />
                </View>

                {error && <Text style={styles.errorText}>{error}</Text>}
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            {isReadOnly ? (
              <Pressable onPress={onClose} style={styles.closeFooterBtn}>
                <Text style={styles.closeFooterText}>Fermer</Text>
              </Pressable>
            ) : (
              <View style={styles.footerRow}>
                {entry && (
                  <Pressable
                    onPress={handleDelete}
                    disabled={deleting || saving}
                    style={styles.deleteBtn}
                  >
                    {deleting ? (
                      <ActivityIndicator size="small" color={COLORS.redText} />
                    ) : (
                      <Trash2 size={18} color={COLORS.textSecondary} />
                    )}
                  </Pressable>
                )}

                <Pressable
                  onPress={handleSave}
                  disabled={saving || deleting}
                  style={styles.saveBtn}
                >
                  {saving ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <>
                      <Check size={17} color={COLORS.white} />
                      <Text style={styles.saveBtnText}>Enregistrer</Text>
                    </>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backdropWrap: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(35,31,32,0.4)",
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "90%",
    overflow: "hidden",
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#e3dad3",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  badgesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 4,
  },
  badgeNeutral: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.bgSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeNeutralText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  badgePredicted: {
    backgroundColor: "#fff3f3",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#e78f93",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgePredictedText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.coralDarkText,
  },
  dateTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bgApp,
    alignItems: "center",
    justifyContent: "center",
  },
  bodyScroll: {
    maxHeight: 520,
  },
  bodyContent: {
    padding: 20,
  },
  toggleCard: {
    backgroundColor: COLORS.bgSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 14,
    gap: 12,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toggleIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  toggleSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  subSection: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 8,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  threeColRow: {
    flexDirection: "row",
    gap: 8,
  },
  intensityBtn: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: "center",
    gap: 4,
  },
  intensityBtnActive: {
    backgroundColor: COLORS.coral50,
    borderColor: COLORS.coral500,
  },
  dropsRow: {
    flexDirection: "row",
    gap: 2,
  },
  intensityText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  protBtn: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: "center",
  },
  protBtnActive: {
    backgroundColor: COLORS.flameBg,
    borderColor: COLORS.flame500,
  },
  protBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  sectionUpper: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: COLORS.textSecondary,
  },
  countText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.plum500,
  },
  charCount: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tagChipSelected: {
    backgroundColor: COLORS.plumBg,
    borderColor: COLORS.plum500,
  },
  tagText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  tagTextSelected: {
    color: COLORS.plumText,
  },
  noteInput: {
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 12,
    minHeight: 84,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.redText,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 28 : 16,
    backgroundColor: COLORS.white,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  deleteBtn: {
    width: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgApp,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.coral500,
    borderRadius: 16,
    paddingVertical: 14,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  closeFooterBtn: {
    backgroundColor: COLORS.textPrimary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
  },
  closeFooterText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  roPeriodCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.coral50,
    borderWidth: 1,
    borderColor: COLORS.coral200,
    borderRadius: 18,
    padding: 14,
  },
  roPeriodIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.coral500,
    alignItems: "center",
    justifyContent: "center",
  },
  roPeriodTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.coralDarkText,
  },
  roPeriodSub: {
    fontSize: 12,
    color: "#a5454e",
    marginTop: 2,
  },
  roPredictedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff7f7",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#e78f93",
    borderRadius: 18,
    padding: 14,
  },
  roPredictedIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.coral100,
    alignItems: "center",
    justifyContent: "center",
  },
  roFlameCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.flameBg,
    borderWidth: 1,
    borderColor: COLORS.flameBorder,
    borderRadius: 18,
    padding: 14,
  },
  roFlameIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.flame500,
    alignItems: "center",
    justifyContent: "center",
  },
  roFlameTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.flameText,
  },
  roFlameSub: {
    fontSize: 12,
    color: "#b45309",
    marginTop: 2,
  },
  protBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  protBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  roSymptomChip: {
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  roSymptomText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  roNoteCard: {
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
  },
  roNoteText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  roEmptyBox: {
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 24,
    alignItems: "center",
    gap: 6,
  },
  roEmptyTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  roSubMuted: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
});
