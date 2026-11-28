import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Info, Link2, ShieldCheck } from "lucide-react-native";
import { COLORS } from "../theme";

interface PartnerPairingViewProps {
  partnerDisplayName: string;
  onJoinCode: (code: string) => Promise<{ error?: string }>;
}

export function PartnerPairingView({
  partnerDisplayName,
  onJoinCode,
}: PartnerPairingViewProps) {
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleChange(raw: string) {
    setCode(raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 6));
    if (error) setError(null);
  }

  async function handleJoin() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await onJoinCode(code);
      if (res.error) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
          () => {}
        );
        setError(res.error);
      } else {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.iconCircle}>
        <Link2 size={26} color={COLORS.coral500} />
      </View>

      <Text style={styles.title}>Bonjour {partnerDisplayName}</Text>
      <Text style={styles.subtitle}>
        Saisissez le code d&apos;invitation à 6 caractères généré par votre
        partenaire pour synchroniser son calendrier en temps réel.
      </Text>

      <TextInput
        value={code}
        onChangeText={handleChange}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={6}
        placeholder="K7M9P2"
        placeholderTextColor={COLORS.textMuted}
        style={styles.codeInput}
      />

      {error && (
        <View style={styles.errorBox}>
          <Info size={15} color={COLORS.redText} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Pressable
        onPress={handleJoin}
        disabled={submitting || code.length !== 6}
        style={[
          styles.submitBtn,
          (submitting || code.length !== 6) && { opacity: 0.45 },
        ]}
      >
        {submitting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <Text style={styles.submitText}>Se lier au calendrier</Text>
        )}
      </Pressable>

      <View style={styles.infoBox}>
        <ShieldCheck size={16} color={COLORS.emerald500} />
        <Text style={styles.infoText}>
          Accès strictement en lecture seule : vous voyez chaque mise à jour
          sans jamais pouvoir modifier ses données.
        </Text>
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
    padding: 22,
    alignItems: "center",
    gap: 14,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.coral50,
    borderWidth: 1,
    borderColor: COLORS.coral100,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 19,
  },
  codeInput: {
    width: "100%",
    backgroundColor: COLORS.bgApp,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    paddingVertical: 14,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 8,
    color: COLORS.textPrimary,
  },
  errorBox: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.redBg,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    borderRadius: 14,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.redText,
  },
  submitBtn: {
    width: "100%",
    backgroundColor: COLORS.coral500,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
  },
  submitText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  infoBox: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: COLORS.bgApp,
    borderRadius: 14,
    padding: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
});
