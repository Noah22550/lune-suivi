import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Database,
  Eye,
  Heart,
  Info,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  Server,
  User,
} from "lucide-react-native";
import { COLORS } from "../theme";
import type { UserRole } from "../types/cycle";

interface AuthScreenProps {
  apiUrl: string;
  serverOnline: boolean;
  serverError: string | null;
  onUpdateApiUrl: (url: string) => Promise<void>;
  onRetryConnection: () => Promise<void>;
  onSignIn: (email: string, password: string) => Promise<{ error?: string }>;
  onSignUp: (
    email: string,
    password: string,
    displayName: string,
    role: UserRole
  ) => Promise<{ error?: string }>;
  onEnterDemo: (role?: UserRole) => void;
}

export function AuthScreen({
  apiUrl,
  serverOnline,
  serverError,
  onUpdateApiUrl,
  onRetryConnection,
  onSignIn,
  onSignUp,
  onEnterDemo,
}: AuthScreenProps) {
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<UserRole>("primary");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverDraft, setServerDraft] = useState(apiUrl);
  const [checkingServer, setCheckingServer] = useState(false);

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      const res =
        tab === "login"
          ? await onSignIn(email, password)
          : await onSignUp(email, password, displayName, role);
      if (res.error) setError(res.error);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveServer() {
    setCheckingServer(true);
    try {
      await onUpdateApiUrl(serverDraft);
      setShowServerConfig(false);
    } finally {
      setCheckingServer(false);
    }
  }

  async function handleRetry() {
    setCheckingServer(true);
    try {
      await onRetryConnection();
    } finally {
      setCheckingServer(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand */}
        <View style={styles.brandWrap}>
          <View style={styles.brandIcon}>
            <Moon size={28} color={COLORS.white} />
          </View>
          <Text style={styles.brandTitle}>Lune</Text>
          <Text style={styles.brandSubtitle}>
            Suivi de cycle synchronisé en temps réel pour votre couple.
          </Text>

          {/* Server status pill */}
          <Pressable
            onPress={() => {
              setServerDraft(apiUrl);
              setShowServerConfig((v) => !v);
            }}
            style={[
              styles.statusPill,
              serverOnline ? styles.statusOnline : styles.statusOffline,
            ]}
          >
            <Database
              size={13}
              color={serverOnline ? COLORS.emeraldText : COLORS.amberText}
            />
            <Text
              style={[
                styles.statusPillText,
                { color: serverOnline ? COLORS.emeraldText : COLORS.amberText },
              ]}
            >
              {serverOnline
                ? "Serveur Lune connecté"
                : "Serveur hors ligne · Configurer"}
            </Text>
          </Pressable>
        </View>

        {/* Server offline or config panel */}
        {(!serverOnline || showServerConfig) && (
          <View style={styles.serverCard}>
            <View style={styles.rowGap}>
              <Server size={16} color={COLORS.coral500} />
              <Text style={styles.serverTitle}>Adresse du serveur Lune</Text>
            </View>
            {!serverOnline && serverError && (
              <Text style={styles.serverErrorText}>{serverError}</Text>
            )}
            <TextInput
              value={serverDraft}
              onChangeText={setServerDraft}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder="http://192.168.1.X:3000 ou https://..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.serverInput}
            />
            <View style={styles.serverActions}>
              <Pressable
                onPress={handleSaveServer}
                disabled={checkingServer}
                style={styles.serverSaveBtn}
              >
                {checkingServer ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.serverSaveText}>Tester &amp; enregistrer</Text>
                )}
              </Pressable>
              <Pressable
                onPress={handleRetry}
                disabled={checkingServer}
                style={styles.serverRetryBtn}
              >
                <RefreshCw size={14} color={COLORS.textPrimary} />
              </Pressable>
            </View>
          </View>
        )}

        {/* Auth Card */}
        <View style={styles.card}>
          {/* Tabs */}
          <View style={styles.tabTrack}>
            <Pressable
              onPress={() => {
                setTab("login");
                setError(null);
              }}
              style={[styles.tabBtn, tab === "login" && styles.tabBtnActive]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === "login" && styles.tabTextActive,
                ]}
              >
                Connexion
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setTab("signup");
                setError(null);
              }}
              style={[styles.tabBtn, tab === "signup" && styles.tabBtnActive]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === "signup" && styles.tabTextActive,
                ]}
              >
                Créer un compte
              </Text>
            </Pressable>
          </View>

          {tab === "signup" && (
            <View style={styles.section}>
              <Text style={styles.labelUpper}>Votre rôle dans le couple</Text>
              <Pressable
                onPress={() => setRole("primary")}
                style={[
                  styles.roleCard,
                  role === "primary" && styles.roleCardPrimary,
                ]}
              >
                <View
                  style={[
                    styles.roleIconBox,
                    role === "primary" && { backgroundColor: COLORS.coral500 },
                  ]}
                >
                  <Heart
                    size={16}
                    color={
                      role === "primary" ? COLORS.white : COLORS.textSecondary
                    }
                  />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.roleTitle}>
                    Partenaire principale (Suivi)
                  </Text>
                  <Text style={styles.roleDesc}>
                    J&apos;ajoute mes règles, rapports, symptômes et notes.
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => setRole("partner")}
                style={[
                  styles.roleCard,
                  role === "partner" && styles.roleCardPartner,
                ]}
              >
                <View
                  style={[
                    styles.roleIconBox,
                    role === "partner" && { backgroundColor: COLORS.textPrimary },
                  ]}
                >
                  <Eye
                    size={16}
                    color={
                      role === "partner" ? COLORS.white : COLORS.textSecondary
                    }
                  />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.roleTitle}>
                    Partenaire (Copain · Lecture seule)
                  </Text>
                  <Text style={styles.roleDesc}>
                    Je consulte son calendrier et ses indications en temps réel.
                  </Text>
                </View>
              </Pressable>

              <Text style={styles.fieldLabel}>Prénom ou surnom</Text>
              <View style={styles.inputRow}>
                <User size={16} color={COLORS.textMuted} />
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder={role === "primary" ? "Ex : Camille" : "Ex : Lucas"}
                  placeholderTextColor={COLORS.textMuted}
                  maxLength={60}
                  style={styles.input}
                />
              </View>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.fieldLabel}>Adresse email</Text>
            <View style={styles.inputRow}>
              <Mail size={16} color={COLORS.textMuted} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                placeholder="vous@exemple.fr"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.fieldLabel}>Mot de passe</Text>
            <View style={styles.inputRow}>
              <Lock size={16} color={COLORS.textMuted} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder={
                  tab === "signup"
                    ? "8 caractères min. (lettres + chiffres)"
                    : "Votre mot de passe"
                }
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Info size={15} color={COLORS.redText} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Pressable
            onPress={handleSubmit}
            disabled={submitting || !serverOnline}
            style={({ pressed }) => [
              styles.submitBtn,
              (!serverOnline || submitting) && styles.submitBtnDisabled,
              pressed && styles.pressed,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.submitText}>
                {tab === "login" ? "Se connecter" : "Créer mon espace Lune"}
              </Text>
            )}
          </Pressable>

          <View style={styles.demoFooter}>
            <Pressable onPress={() => onEnterDemo("primary")}>
              <Text style={styles.demoLink}>
                Ou essayer en mode démo hors ligne →
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.securityFootnote}>
          Token stocké dans le trousseau chiffré du téléphone · Notes chiffrées
          AES-256-GCM.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 32,
    gap: 16,
  },
  brandWrap: {
    alignItems: "center",
    gap: 8,
  },
  brandIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: COLORS.coral500,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.coral500,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 5,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    paddingHorizontal: 16,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  statusOnline: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
  },
  statusOffline: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: "600",
  },
  serverCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
  },
  rowGap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  serverTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  serverErrorText: {
    fontSize: 12,
    color: COLORS.amberText,
    lineHeight: 17,
  },
  serverInput: {
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  serverActions: {
    flexDirection: "row",
    gap: 8,
  },
  serverSaveBtn: {
    flex: 1,
    backgroundColor: COLORS.textPrimary,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  serverSaveText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
  },
  serverRetryBtn: {
    width: 42,
    borderRadius: 12,
    backgroundColor: COLORS.bgSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    gap: 14,
  },
  tabTrack: {
    flexDirection: "row",
    backgroundColor: COLORS.bgSoft,
    borderRadius: 16,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },
  tabBtnActive: {
    backgroundColor: COLORS.white,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.textPrimary,
  },
  section: {
    gap: 8,
  },
  labelUpper: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: COLORS.textSecondary,
  },
  roleCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  roleCardPrimary: {
    borderColor: COLORS.coral500,
    backgroundColor: COLORS.coral50,
  },
  roleCardPartner: {
    borderColor: COLORS.textPrimary,
    backgroundColor: COLORS.bgSubtle,
  },
  roleIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  roleTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  roleDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  errorBox: {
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
    backgroundColor: COLORS.coral500,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 4,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.88,
  },
  submitText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  demoFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
    alignItems: "center",
  },
  demoLink: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  securityFootnote: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "center",
    paddingHorizontal: 12,
  },
});
