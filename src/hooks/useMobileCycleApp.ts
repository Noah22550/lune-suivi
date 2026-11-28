import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { apiRequest, normalizeApiUrl, resolveDefaultApiUrl } from "../lib/api";
import { isEntryEmpty } from "../lib/cycle";
import {
  createDemoInviteCode,
  createSeedDemoState,
  type DemoCoupleState,
} from "../lib/demo-store";
import { secureStorage } from "../lib/storage";
import type {
  CoupleLink,
  CycleSettings,
  DailyEntry,
  DailyEntryDraft,
  InviteCodeInfo,
  UserProfile,
  UserRole,
} from "../types/cycle";

export type AppMode = "api" | "demo";
export type SyncStatus = "idle" | "connected" | "disconnected";

interface WorkspacePayload {
  authenticated: boolean;
  needsEmailConfirmation?: boolean;
  email?: string;
  sessionToken?: string;
  user?: UserProfile & { email: string };
  couple?: CoupleLink | null;
  linkedPartner?: UserProfile | null;
  inviteCode?: InviteCodeInfo | null;
  settings?: CycleSettings;
  entries?: DailyEntry[];
}

const DEFAULT_SETTINGS: CycleSettings = {
  user_id: "",
  default_cycle_length: 28,
  default_period_length: 5,
};

const POLL_INTERVAL_MS = 4000;

export function useMobileCycleApp() {
  const [mode, setMode] = useState<AppMode>("api");
  const [demoRole, setDemoRole] = useState<UserRole>("primary");
  const [demoState, setDemoState] = useState<DemoCoupleState | null>(null);

  const [apiUrl, setApiUrl] = useState<string>(() => resolveDefaultApiUrl());
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [serverOnline, setServerOnline] = useState<boolean>(true);
  const [serverError, setServerError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [couple, setCouple] = useState<CoupleLink | null>(null);
  const [linkedPartner, setLinkedPartner] = useState<UserProfile | null>(null);
  const [inviteCode, setInviteCode] = useState<InviteCodeInfo | null>(null);
  const [settings, setSettings] = useState<CycleSettings>(DEFAULT_SETTINGS);
  const [entries, setEntries] = useState<DailyEntry[]>([]);

  const apiUrlRef = useRef(apiUrl);
  const tokenRef = useRef(token);
  apiUrlRef.current = apiUrl;
  tokenRef.current = token;

  const applyWorkspace = useCallback((payload: WorkspacePayload) => {
    if (!payload.authenticated || !payload.user) {
      setUserEmail(null);
      setProfile(null);
      setCouple(null);
      setLinkedPartner(null);
      setInviteCode(null);
      setSettings(DEFAULT_SETTINGS);
      setEntries([]);
      setSyncStatus("idle");
      return;
    }

    setUserEmail(payload.user.email);
    setProfile({
      id: payload.user.id,
      role: payload.user.role,
      display_name: payload.user.display_name,
      created_at: payload.user.created_at,
    });
    setCouple(payload.couple ?? null);
    setLinkedPartner(payload.linkedPartner ?? null);
    setInviteCode(payload.inviteCode ?? null);
    setSettings(payload.settings ?? DEFAULT_SETTINGS);
    setEntries(payload.entries ?? []);
    setSyncStatus("connected");
  }, []);

  const syncFromServer = useCallback(
    async (overrideUrl?: string, overrideToken?: string | null) => {
      const targetUrl = overrideUrl ?? apiUrlRef.current;
      const activeToken =
        overrideToken !== undefined ? overrideToken : tokenRef.current;

      const healthRes = await apiRequest<{ ok?: boolean }>(
        targetUrl,
        "/api/health",
        { timeoutMs: 35_000 }
      );

      if (!healthRes.ok || !healthRes.data.ok) {
        setServerOnline(false);
        setServerError(
          healthRes.data.error ||
            `Serveur inaccessible sur ${targetUrl}. Vérifiez qu'il est démarré.`
        );
        setSyncStatus("disconnected");
        return;
      }

      setServerOnline(true);
      setServerError(null);

      if (!activeToken) {
        applyWorkspace({ authenticated: false });
        return;
      }

      const wsRes = await apiRequest<WorkspacePayload>(
        targetUrl,
        "/api/workspace",
        { token: activeToken, timeoutMs: 35_000 }
      );

      if (wsRes.ok) {
        if (!wsRes.data.authenticated) {
          await secureStorage.clearSessionToken();
          setToken(null);
        }
        applyWorkspace(wsRes.data);
      } else {
        setSyncStatus("disconnected");
      }
    },
    [applyWorkspace]
  );

  // Initial load: restore custom API URL & encrypted Bearer token from SecureStore
  useEffect(() => {
    let active = true;
    (async () => {
      const [savedUrl, savedToken] = await Promise.all([
        secureStorage.getCustomApiUrl(),
        secureStorage.getSessionToken(),
      ]);

      const resolvedUrl = savedUrl ? normalizeApiUrl(savedUrl) : resolveDefaultApiUrl();
      if (!active) return;

      setApiUrl(resolvedUrl);
      setToken(savedToken);
      apiUrlRef.current = resolvedUrl;
      tokenRef.current = savedToken;

      await syncFromServer(resolvedUrl, savedToken);
      if (active) setIsLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [syncFromServer]);

  // Real-time background synchronization while authenticated + foreground refresh
  useEffect(() => {
    if (mode !== "api" || !token || !profile) return;

    const timer = setInterval(() => {
      syncFromServer();
    }, POLL_INTERVAL_MS);

    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        syncFromServer();
      }
    });

    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [mode, token, profile, syncFromServer]);

  const updateApiUrl = useCallback(
    async (rawUrl: string) => {
      const cleaned = normalizeApiUrl(rawUrl);
      if (!cleaned) {
        await secureStorage.clearCustomApiUrl();
        const def = resolveDefaultApiUrl();
        setApiUrl(def);
        apiUrlRef.current = def;
        await syncFromServer(def, tokenRef.current);
        return;
      }
      await secureStorage.setCustomApiUrl(cleaned);
      setApiUrl(cleaned);
      apiUrlRef.current = cleaned;
      await syncFromServer(cleaned, tokenRef.current);
    },
    [syncFromServer]
  );

  const refreshData = useCallback(async () => {
    if (mode === "demo") return;
    setIsRefreshing(true);
    try {
      await syncFromServer();
    } finally {
      setIsRefreshing(false);
    }
  }, [mode, syncFromServer]);

  // -------------------------------------------------------------------------
  // Auth
  // -------------------------------------------------------------------------

  const signIn = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{
      error?: string;
      needsEmailConfirmation?: boolean;
      email?: string;
    }> => {
      const res = await apiRequest<WorkspacePayload>(
        apiUrlRef.current,
        "/api/auth/login",
        {
          method: "POST",
          body: { email, password },
        }
      );

      if (!res.ok) {
        return {
          error: res.data.error || "Connexion impossible.",
          needsEmailConfirmation: res.data.needsEmailConfirmation,
          email: res.data.email,
        };
      }

      if (res.data.sessionToken) {
        await secureStorage.setSessionToken(res.data.sessionToken);
        setToken(res.data.sessionToken);
        tokenRef.current = res.data.sessionToken;
      }

      setServerOnline(true);
      setServerError(null);
      applyWorkspace(res.data);
      return {};
    },
    [applyWorkspace]
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
      role: UserRole
    ): Promise<{
      error?: string;
      needsEmailConfirmation?: boolean;
      email?: string;
    }> => {
      const res = await apiRequest<WorkspacePayload>(
        apiUrlRef.current,
        "/api/auth/signup",
        {
          method: "POST",
          body: { email, password, displayName, role },
        }
      );

      if (!res.ok) {
        return { error: res.data.error || "Inscription impossible." };
      }

      if (res.data.needsEmailConfirmation) {
        return {
          needsEmailConfirmation: true,
          email: res.data.email || email,
        };
      }

      if (res.data.sessionToken) {
        await secureStorage.setSessionToken(res.data.sessionToken);
        setToken(res.data.sessionToken);
        tokenRef.current = res.data.sessionToken;
      }

      setServerOnline(true);
      setServerError(null);
      applyWorkspace(res.data);
      return {};
    },
    [applyWorkspace]
  );

  const requestPasswordReset = useCallback(
    async (
      email: string
    ): Promise<{ error?: string; message?: string }> => {
      const res = await apiRequest<{ message?: string }>(
        apiUrlRef.current,
        "/api/auth/forgot-password",
        {
          method: "POST",
          body: { email },
        }
      );
      if (!res.ok) {
        return {
          error:
            res.data.error ||
            "Impossible d'envoyer l'email de réinitialisation.",
        };
      }
      return { message: res.data.message };
    },
    []
  );

  const resendVerification = useCallback(
    async (
      email: string
    ): Promise<{ error?: string; message?: string }> => {
      const res = await apiRequest<{ message?: string }>(
        apiUrlRef.current,
        "/api/auth/resend-verification",
        {
          method: "POST",
          body: { email },
        }
      );
      if (!res.ok) {
        return {
          error:
            res.data.error ||
            "Impossible de renvoyer l'email de confirmation.",
        };
      }
      return { message: res.data.message };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (mode === "demo") {
      setMode("api");
      setDemoState(null);
      return;
    }
    if (tokenRef.current) {
      await apiRequest(apiUrlRef.current, "/api/auth/logout", {
        method: "POST",
        token: tokenRef.current,
      });
    }
    await secureStorage.clearSessionToken();
    setToken(null);
    tokenRef.current = null;
    applyWorkspace({ authenticated: false });
  }, [mode, applyWorkspace]);

  const signOutAllDevices = useCallback(async () => {
    if (mode === "demo") {
      setMode("api");
      setDemoState(null);
      return;
    }
    if (tokenRef.current) {
      await apiRequest(apiUrlRef.current, "/api/auth/logout-all", {
        method: "POST",
        token: tokenRef.current,
      });
    }
    await secureStorage.clearSessionToken();
    setToken(null);
    tokenRef.current = null;
    applyWorkspace({ authenticated: false });
  }, [mode, applyWorkspace]);

  // -------------------------------------------------------------------------
  // Demo Mode
  // -------------------------------------------------------------------------

  const enterDemoMode = useCallback((initialRole: UserRole = "primary") => {
    setDemoState((prev) => prev ?? createSeedDemoState());
    setDemoRole(initialRole);
    setMode("demo");
    setIsLoading(false);
  }, []);

  const switchDemoRole = useCallback((role: UserRole) => {
    setDemoRole(role);
  }, []);

  const resetDemoData = useCallback(() => {
    setDemoState(createSeedDemoState());
  }, []);

  // -------------------------------------------------------------------------
  // Couple & Profile
  // -------------------------------------------------------------------------

  const generateInviteCode = useCallback(async (): Promise<{
    error?: string;
  }> => {
    if (mode === "demo" && demoState) {
      if (demoRole !== "primary") {
        return { error: "Réservé à la partenaire principale." };
      }
      setDemoState({ ...demoState, inviteCode: createDemoInviteCode() });
      return {};
    }

    const res = await apiRequest<InviteCodeInfo>(
      apiUrlRef.current,
      "/api/couple/invite",
      { method: "POST", token: tokenRef.current }
    );
    if (!res.ok) {
      return { error: res.data.error || "Erreur de génération." };
    }
    setInviteCode({ code: res.data.code, expires_at: res.data.expires_at });
    return {};
  }, [mode, demoState, demoRole]);

  const joinCoupleByCode = useCallback(
    async (code: string): Promise<{ error?: string }> => {
      const cleaned = code.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
      if (cleaned.length !== 6) {
        return { error: "Le code doit contenir exactement 6 caractères." };
      }

      if (mode === "demo" && demoState) {
        if (!demoState.inviteCode || demoState.inviteCode.code !== cleaned) {
          return { error: "Code invalide en mode démo." };
        }
        setDemoState({ ...demoState, isLinked: true, inviteCode: null });
        return {};
      }

      const res = await apiRequest<WorkspacePayload>(
        apiUrlRef.current,
        "/api/couple/join",
        {
          method: "POST",
          token: tokenRef.current,
          body: { code: cleaned },
        }
      );
      if (!res.ok) {
        return { error: res.data.error || "Impossible de lier le couple." };
      }
      applyWorkspace(res.data);
      return {};
    },
    [mode, demoState, applyWorkspace]
  );

  const unlinkCouple = useCallback(async (): Promise<{ error?: string }> => {
    if (mode === "demo" && demoState) {
      setDemoState({
        ...demoState,
        isLinked: false,
        inviteCode: createDemoInviteCode(),
      });
      return {};
    }

    const res = await apiRequest(apiUrlRef.current, "/api/couple", {
      method: "DELETE",
      token: tokenRef.current,
    });
    if (!res.ok) {
      return { error: res.data.error || "Impossible de délier." };
    }
    await syncFromServer();
    return {};
  }, [mode, demoState, syncFromServer]);

  const updateDisplayName = useCallback(
    async (displayName: string): Promise<{ error?: string }> => {
      const trimmed = displayName.trim();
      if (!trimmed || trimmed.length > 60) {
        return { error: "Prénom invalide." };
      }

      if (mode === "demo" && demoState) {
        setDemoState(
          demoRole === "primary"
            ? {
                ...demoState,
                primaryProfile: {
                  ...demoState.primaryProfile,
                  display_name: trimmed,
                },
              }
            : {
                ...demoState,
                partnerProfile: {
                  ...demoState.partnerProfile,
                  display_name: trimmed,
                },
              }
        );
        return {};
      }

      const res = await apiRequest(apiUrlRef.current, "/api/profile", {
        method: "PATCH",
        token: tokenRef.current,
        body: { displayName: trimmed },
      });
      if (!res.ok) return { error: res.data.error || "Mise à jour impossible." };
      setProfile((prev) => (prev ? { ...prev, display_name: trimmed } : prev));
      return {};
    },
    [mode, demoState, demoRole]
  );

  // -------------------------------------------------------------------------
  // Daily Entries & Settings (Primary only)
  // -------------------------------------------------------------------------

  const deleteEntry = useCallback(
    async (entryDate: string): Promise<{ error?: string }> => {
      if (mode === "demo" && demoState) {
        if (demoRole !== "primary") return { error: "Lecture seule." };
        setDemoState({
          ...demoState,
          entries: demoState.entries.filter((e) => e.entry_date !== entryDate),
        });
        return {};
      }

      const previous = entries;
      setEntries((prev) => prev.filter((e) => e.entry_date !== entryDate));

      const res = await apiRequest(
        apiUrlRef.current,
        `/api/entries/${encodeURIComponent(entryDate)}`,
        { method: "DELETE", token: tokenRef.current }
      );
      if (!res.ok) {
        setEntries(previous);
        return { error: res.data.error || "Suppression impossible." };
      }
      return {};
    },
    [mode, demoState, demoRole, entries]
  );

  const saveEntry = useCallback(
    async (draft: DailyEntryDraft): Promise<{ error?: string }> => {
      if (isEntryEmpty(draft)) {
        return deleteEntry(draft.entry_date);
      }

      const normalized = {
        entry_date: draft.entry_date,
        is_period: draft.is_period,
        flow_intensity: draft.is_period
          ? (draft.flow_intensity ?? "medium")
          : null,
        had_intercourse: draft.had_intercourse,
        intercourse_protected: draft.had_intercourse
          ? draft.intercourse_protected
          : null,
        symptoms: Array.from(new Set(draft.symptoms)),
        note: draft.note.trim(),
      };

      if (mode === "demo" && demoState) {
        if (demoRole !== "primary") return { error: "Lecture seule." };
        const nextEntry: DailyEntry = {
          id: `demo-${normalized.entry_date}`,
          user_id: demoState.primaryProfile.id,
          ...normalized,
          updated_at: new Date().toISOString(),
        };
        setDemoState({
          ...demoState,
          entries: [
            ...demoState.entries.filter(
              (e) => e.entry_date !== normalized.entry_date
            ),
            nextEntry,
          ].sort((a, b) => a.entry_date.localeCompare(b.entry_date)),
        });
        return {};
      }

      const previous = entries;
      if (profile) {
        const optimistic: DailyEntry = {
          id: `temp-${normalized.entry_date}`,
          user_id: profile.id,
          ...normalized,
        };
        setEntries((prev) =>
          [
            ...prev.filter((e) => e.entry_date !== normalized.entry_date),
            optimistic,
          ].sort((a, b) => a.entry_date.localeCompare(b.entry_date))
        );
      }

      const res = await apiRequest<{ entry?: DailyEntry }>(
        apiUrlRef.current,
        `/api/entries/${encodeURIComponent(normalized.entry_date)}`,
        {
          method: "PUT",
          token: tokenRef.current,
          body: normalized,
        }
      );

      if (!res.ok) {
        setEntries(previous);
        return { error: res.data.error || "Enregistrement impossible." };
      }

      if (res.data.entry) {
        const saved = res.data.entry;
        setEntries((prev) =>
          [
            ...prev.filter((e) => e.entry_date !== saved.entry_date),
            saved,
          ].sort((a, b) => a.entry_date.localeCompare(b.entry_date))
        );
      }
      return {};
    },
    [mode, demoState, demoRole, profile, entries, deleteEntry]
  );

  const saveSettings = useCallback(
    async (
      cycleLength: number,
      periodLength: number
    ): Promise<{ error?: string }> => {
      const clampedCycle = Math.min(45, Math.max(18, Math.round(cycleLength)));
      const clampedPeriod = Math.min(12, Math.max(2, Math.round(periodLength)));

      if (mode === "demo" && demoState) {
        if (demoRole !== "primary") return { error: "Lecture seule." };
        setDemoState({
          ...demoState,
          settings: {
            ...demoState.settings,
            default_cycle_length: clampedCycle,
            default_period_length: clampedPeriod,
          },
        });
        return {};
      }

      const res = await apiRequest<{ settings?: CycleSettings }>(
        apiUrlRef.current,
        "/api/settings",
        {
          method: "PUT",
          token: tokenRef.current,
          body: {
            default_cycle_length: clampedCycle,
            default_period_length: clampedPeriod,
          },
        }
      );

      if (!res.ok) return { error: res.data.error || "Erreur d'enregistrement." };
      if (res.data.settings) setSettings(res.data.settings);
      return {};
    },
    [mode, demoState, demoRole]
  );

  // -------------------------------------------------------------------------
  // Derived State
  // -------------------------------------------------------------------------

  const activeProfile: UserProfile | null = useMemo(() => {
    if (mode === "demo" && demoState) {
      return demoRole === "primary"
        ? demoState.primaryProfile
        : demoState.partnerProfile;
    }
    return profile;
  }, [mode, demoState, demoRole, profile]);

  const activeCouple: CoupleLink | null = useMemo(() => {
    if (mode === "demo" && demoState) {
      return demoState.isLinked
        ? {
            id: "demo-couple",
            primary_user_id: demoState.primaryProfile.id,
            partner_user_id: demoState.partnerProfile.id,
            created_at: new Date().toISOString(),
          }
        : null;
    }
    return couple;
  }, [mode, demoState, couple]);

  const activeLinkedPartner: UserProfile | null = useMemo(() => {
    if (mode === "demo" && demoState) {
      if (!demoState.isLinked) return null;
      return demoRole === "primary"
        ? demoState.partnerProfile
        : demoState.primaryProfile;
    }
    return linkedPartner;
  }, [mode, demoState, demoRole, linkedPartner]);

  const activeInviteCode: InviteCodeInfo | null = useMemo(() => {
    if (mode === "demo" && demoState) {
      return demoRole === "primary" && !demoState.isLinked
        ? demoState.inviteCode
        : null;
    }
    return inviteCode;
  }, [mode, demoState, demoRole, inviteCode]);

  const activeSettings: CycleSettings = useMemo(() => {
    if (mode === "demo" && demoState) {
      return demoRole === "partner" && !demoState.isLinked
        ? DEFAULT_SETTINGS
        : demoState.settings;
    }
    return settings;
  }, [mode, demoState, demoRole, settings]);

  const activeEntries: DailyEntry[] = useMemo(() => {
    if (mode === "demo" && demoState) {
      return demoRole === "partner" && !demoState.isLinked
        ? []
        : demoState.entries;
    }
    return entries;
  }, [mode, demoState, demoRole, entries]);

  const entriesByDate = useMemo(() => {
    const map: Record<string, DailyEntry> = {};
    for (const e of activeEntries) map[e.entry_date] = e;
    return map;
  }, [activeEntries]);

  return {
    mode,
    apiUrl,
    serverOnline,
    serverError,
    isLoading: mode === "demo" ? false : isLoading,
    isRefreshing,
    syncStatus: mode === "demo" ? ("connected" as SyncStatus) : syncStatus,
    userEmail:
      mode === "demo"
        ? demoRole === "primary"
          ? "camille@demo.lune"
          : "lucas@demo.lune"
        : userEmail,
    profile: activeProfile,
    couple: activeCouple,
    linkedPartner: activeLinkedPartner,
    inviteCode: activeInviteCode,
    settings: activeSettings,
    entries: activeEntries,
    entriesByDate,
    isReadOnly: activeProfile?.role === "partner",
    updateApiUrl,
    refreshData,
    signIn,
    signUp,
    requestPasswordReset,
    resendVerification,
    signOut,
    signOutAllDevices,
    enterDemoMode,
    switchDemoRole,
    resetDemoData,
    generateInviteCode,
    joinCoupleByCode,
    unlinkCouple,
    updateDisplayName,
    saveEntry,
    deleteEntry,
    saveSettings,
  };
}
