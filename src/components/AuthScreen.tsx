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
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  Info,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  User,
} from "lucide-react-native";
import { COLORS } from "../theme";
import type { UserRole } from "../types/cycle";

interface AuthScreenProps {
  serverOnline: boolean;
  serverError: string | null;
  onRetryConnection: () => Promise<void>;
  onSignIn: (
    email: string,
    password: string
  ) => Promise<{
    error?: string;
    needsEmailConfirmation?: boolean;
    email?: string;
  }>;
  onSignUp: (
    email: string,
    password: string,
    displayName: string,
    role: UserRole
  ) => Promise<{
    error?: string;
    needsEmailConfirmation?: boolean;
    email?: string;
  }>;
  onForgotPassword: (
    email: string
  ) => Promise<{ error?: string; message?: string }>;
  onResendVerification: (
    email: string
  ) => Promise<{ error?: string; message?: string }>;
  onEnterDemo: (role?: UserRole) => void;
}

type AuthView = "login" | "signup" | "forgot" | "verify_sent";

export function AuthScreen({
  serverOnline,
  serverError,
  onRetryConnection,
  onSignIn,
  onSignUp,
  onForgotPassword,
  onResendVerification,
  onEnterDemo,
}: AuthScreenProps) {
  const [view, setView] = useState<AuthView>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<UserRole>("primary");

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    setInfoMessage(null);
    setUnverifiedEmail(null);
    setSubmitting(true);
    try {
      if (view === "forgot") {
        const res = await onForgotPassword(email);
        if (res.error) setError(res.error);
        else {
          setInfoMessage(
            res.message ||
              "Si un compte correspond à cette adresse, un lien de réinitialisation vient d'être envoyé."
          );
        }
        return;
      }

      if (view === "login") {
        const res = await onSignIn(email, password);
        if (res.needsEmailConfirmation) {
          setUnverifiedEmail(res.email || email);
          setError(
            res.error ||
              "Veuillez confirmer votre adresse email avant de vous connecter."
          );
        } else if (res.error) {
          setError(res.error);
        }
      } else if (view === "signup") {
        const res = await onSignUp(email, password, displayName, role);
        if (res.error) {
          setError(res.error);
        } else if (res.needsEmailConfirmation) {
          setUnverifiedEmail(res.email || email);
          setView("verify_sent");
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    const target = unverifiedEmail || email;
    if (!target) return;
    setResending(true);
    setError(null);
    setInfoMessage(null);
    try {
      const res = await onResendVerification(target);
      if (res.error) setError(res.error);
      else {
        setInfoMessage(
          res.message || "Un nouvel email de confirmation a été envoyé."
        );
      }
    } finally {
      setResending(false);
    }
  }

  async function handleRetry() {
    setRetrying(true);
    try {
      await onRetryConnection();
    } finally {
      setRetrying(false);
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
        </View>

        {/* Service offline alert */}
        {!serverOnline && (
          <View style={styles.offlineCard}>
            <Text style={styles.offlineText}>
              {serverError ||
                "Le service se réveille ou est momentanément indisponible. Réessayez dans quelques secondes."}
            </Text>
            <Pressable
              onPress={handleRetry}
              disabled={retrying}
              style={styles.retryBtn}
            >
              {retrying ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <RefreshCw size={14} color={COLORS.white} />
                  <Text style={styles.retryText}>Réessayer</Text>
                </>
              )}
            </Pressable>
          </View>
        )}

        {/* Auth Card */}
        <View style={styles.card}>
          {view === "verify_sent" ? (
            <View style={styles.centerBlock}>
              <View style={styles.successCircle}>
                <CheckCircle2 size={26} color={COLORS.emeraldText} />
              </View>
              <Text style={styles.cardTitle}>Confirmez votre email</Text>
              <Text style={styles.cardDesc}>
                Un email de confirmation a été envoyé à{" "}
                <Text style={{ fontWeight: "700", color: COLORS.textPrimary }}>
                  {unverifiedEmail || email}
                </Text>
                . Cliquez sur le lien reçu pour activer votre compte.
              </Text>

              {infoMessage && (
                <View style={styles.infoBox}>
                  <Text style={styles.infoText}>{infoMessage}</Text>
                </View>
              )}
              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Pressable
                onPress={() => {
                  setView("login");
                  setError(null);
                  setInfoMessage(null);
                }}
                style={styles.submitBtn}
              >
                <Text style={styles.submitText}>Aller à la connexion</Text>
              </Pressable>
              <Pressable
                onPress={handleResend}
                disabled={resending}
                style={styles.secondaryBtn}
              >
                {resending ? (
                  <ActivityIndicator size="small" color={COLORS.textPrimary} />
                ) : (
                  <Text style={styles.secondaryBtnText}>
                    Renvoyer l&apos;email de confirmation
                  </Text>
                )}
              </Pressable>
            </View>
          ) : view === "forgot" ? (
            <View style={{ gap: 14 }}>
              <Pressable
                onPress={() => {
                  setView("login");
                  setError(null);
                  setInfoMessage(null);
                }}
                style={styles.backRow}
              >
                <ArrowLeft size={14} color={COLORS.textSecondary} />
                <Text style={styles.backText}>Retour à la connexion</Text>
              </Pressable>

              <Text style={styles.cardTitle}>Mot de passe oublié</Text>
              <Text style={styles.cardDescLeft}>
                Saisissez votre adresse email : vous recevrez un lien sécurisé
                valable 1 heure pour créer un nouveau mot de passe.
              </Text>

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

              {infoMessage && (
                <View style={styles.infoBox}>
                  <Text style={styles.infoText}>{infoMessage}</Text>
                </View>
              )}
              {error && (
                <View style={styles.errorBox}>
                  <Info size={15} color={COLORS.redText} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Pressable
                onPress={handleSubmit}
                disabled={submitting || !serverOnline}
                style={[
                  styles.submitBtn,
                  (!serverOnline || submitting) && styles.submitBtnDisabled,
                ]}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.submitText}>
                    Envoyer le lien par email
                  </Text>
                )}
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.tabTrack}>
                <Pressable
                  onPress={() => {
                    setView("login");
                    setError(null);
                    setInfoMessage(null);
                    setUnverifiedEmail(null);
                  }}
                  style={[styles.tabBtn, view === "login" && styles.tabBtnActive]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      view === "login" && styles.tabTextActive,
                    ]}
                  >
                    Connexion
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setView("signup");
                    setError(null);
                    setInfoMessage(null);
                    setUnverifiedEmail(null);
                  }}
                  style={[
                    styles.tabBtn,
                    view === "signup" && styles.tabBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      view === "signup" && styles.tabTextActive,
                    ]}
                  >
                    Créer un compte
                  </Text>
                </Pressable>
              </View>

              {view === "signup" && (
                <View style={styles.section}>
                  <Text style={styles.labelUpper}>
                    Votre rôle dans le couple
                  </Text>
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
                        role === "primary" && {
                          backgroundColor: COLORS.coral500,
                        },
                      ]}
                    >
                      <Heart
                        size={16}
                        color={
                          role === "primary"
                            ? COLORS.white
                            : COLORS.textSecondary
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
                        role === "partner" && {
                          backgroundColor: COLORS.textPrimary,
                        },
                      ]}
                    >
                      <Eye
                        size={16}
                        color={
                          role === "partner"
                            ? COLORS.white
                            : COLORS.textSecondary
                        }
                      />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.roleTitle}>
                        Partenaire (Copain · Lecture seule)
                      </Text>
                      <Text style={styles.roleDesc}>
                        Je consulte son calendrier et ses indications en temps
                        réel.
                      </Text>
                    </View>
                  </Pressable>

                  <Text style={styles.fieldLabel}>Prénom ou surnom</Text>
                  <View style={styles.inputRow}>
                    <User size={16} color={COLORS.textMuted} />
                    <TextInput
                      value={displayName}
                      onChangeText={setDisplayName}
                      placeholder={
                        role === "primary" ? "Ex : Camille" : "Ex : Lucas"
                      }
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
                <View style={styles.passwordLabelRow}>
                  <Text style={styles.fieldLabel}>Mot de passe</Text>
                  {view === "login" && (
                    <Pressable
                      onPress={() => {
                        setView("forgot");
                        setError(null);
                        setInfoMessage(null);
                      }}
                    >
                      <Text style={styles.forgotLink}>
                        Mot de passe oublié ?
                      </Text>
                    </Pressable>
                  )}
                </View>
                <View style={styles.inputRow}>
                  <Lock size={16} color={COLORS.textMuted} />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholder={
                      view === "signup"
                        ? "8 caractères min. (lettres + chiffres)"
                        : "Votre mot de passe"
                    }
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                  />
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    hitSlop={8}
                    accessibilityLabel={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={COLORS.textSecondary} />
                    ) : (
                      <Eye size={18} color={COLORS.textSecondary} />
                    )}
                  </Pressable>
                </View>
              </View>

              {infoMessage && (
                <View style={styles.infoBox}>
                  <Text style={styles.infoText}>{infoMessage}</Text>
                </View>
              )}

              {error && (
                <View style={styles.errorCard}>
                  <View style={styles.errorRow}>
                    <Info size={15} color={COLORS.redText} />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                  {unverifiedEmail && (
                    <Pressable
                      onPress={handleResend}
                      disabled={resending}
                      style={{ marginTop: 6 }}
                    >
                      <Text style={styles.resendInlineText}>
                        {resending
                          ? "Envoi en cours…"
                          : "Renvoyer l'email de confirmation"}
                      </Text>
                    </Pressable>
                  )}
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
                    {view === "login"
                      ? "Se connecter"
                      : "Créer mon espace Lune"}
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
            </>
          )}
        </View>

        <Text style={styles.securityFootnote}>
          Espace privé et chiffré, réservé exclusivement à votre couple.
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
  offlineCard: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    borderRadius: 20,
    padding: 14,
    gap: 10,
  },
  offlineText: {
    fontSize: 12,
    color: COLORS.amberText,
    lineHeight: 17,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: COLORS.amberText,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  retryText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    gap: 14,
  },
  centerBlock: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  successCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.emeraldBg,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 19,
  },
  cardDescLeft: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  backText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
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
  passwordLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  forgotLink: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.coral500,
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
  infoBox: {
    width: "100%",
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    borderRadius: 14,
    padding: 12,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.emeraldText,
    lineHeight: 17,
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
  errorCard: {
    width: "100%",
    backgroundColor: COLORS.redBg,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    borderRadius: 14,
    padding: 12,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.redText,
  },
  resendInlineText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.redText,
    textDecorationLine: "underline",
  },
  submitBtn: {
    width: "100%",
    backgroundColor: COLORS.coral500,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 4,
  },
  secondaryBtn: {
    width: "100%",
    backgroundColor: COLORS.bgSoft,
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: "center",
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "700",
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
