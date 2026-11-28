import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "lune_mobile_session_token";
const API_URL_KEY = "lune_mobile_api_url";

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // ignore
    }
    return;
  }
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore
  }
}

export const secureStorage = {
  getSessionToken: () => getItem(TOKEN_KEY),
  setSessionToken: (token: string) => setItem(TOKEN_KEY, token),
  clearSessionToken: () => deleteItem(TOKEN_KEY),
  getCustomApiUrl: () => getItem(API_URL_KEY),
  setCustomApiUrl: (url: string) => setItem(API_URL_KEY, url),
  clearCustomApiUrl: () => deleteItem(API_URL_KEY),
};
