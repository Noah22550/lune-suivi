import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Résout automatiquement l'URL du serveur API Lune :
 * 1. URL personnalisée saisie par l'utilisateur dans l'app
 * 2. Variable EXPO_PUBLIC_API_URL (.env) pour la production en ligne
 * 3. Détection automatique de l'IP locale du PC hôte Expo Go (ex. http://192.168.1.25:3000)
 * 4. Fallback http://localhost:3000 (ou 10.0.2.2 sur émulateur Android)
 */
export function resolveDefaultApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return normalizeApiUrl(envUrl);
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(":")[0];
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return `http://${host}:3000`;
    }
  }

  if (Platform.OS === "android") {
    return "http://10.0.2.2:3000";
  }

  return "http://localhost:3000";
}

export function normalizeApiUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T & { error?: string };
}

export async function apiRequest<T>(
  baseUrl: string,
  path: string,
  options?: {
    method?: string;
    token?: string | null;
    body?: unknown;
    timeoutMs?: number;
  }
): Promise<ApiResult<T>> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options?.timeoutMs ?? 10_000
  );

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Lune-Client": "mobile",
    };

    if (options?.token) {
      headers.Authorization = `Bearer ${options.token}`;
    }

    const res = await fetch(`${normalizeApiUrl(baseUrl)}${path}`, {
      method: options?.method ?? "GET",
      headers,
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const aborted = (err as { name?: string })?.name === "AbortError";
    return {
      ok: false,
      status: 0,
      data: {
        error: aborted
          ? "Délai dépassé. Vérifiez que votre serveur Lune est accessible."
          : "Impossible de joindre le serveur Lune. Vérifiez le Wi-Fi ou l'URL du serveur.",
      } as T & { error?: string },
    };
  } finally {
    clearTimeout(timeout);
  }
}
