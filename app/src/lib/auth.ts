import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "citizen.jwt";
const PUSH_KEY = "citizen.pushToken";
const PREFS_KEY = "citizen.prefs";

export type ActiveMed = {
  id: string;
  name: string;
  dose: string;
  timesPerDay: number;
  startDate: string;
  endDate?: string | null;
  notes?: string;
  notificationIds?: string[];
};

export type Prefs = {
  defaultRadiusKm?: 10 | 50 | 200 | 500 | 1000;
  favoriteUbsIds?: string[];
  recentSearches?: string[];
  activeMeds?: ActiveMed[];
};

export const prefs = {
  async get(): Promise<Prefs> {
    const raw = await SecureStore.getItemAsync(PREFS_KEY);
    if (!raw) return {};
    try {
      return JSON.parse(raw) as Prefs;
    } catch {
      return {};
    }
  },
  async set(patch: Partial<Prefs>): Promise<Prefs> {
    const current = await this.get();
    const next = { ...current, ...patch };
    await SecureStore.setItemAsync(PREFS_KEY, JSON.stringify(next));
    return next;
  },
  async clear(): Promise<void> {
    await SecureStore.deleteItemAsync(PREFS_KEY);
  },
};

export const auth = {
  async getToken(): Promise<string | null> {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async setToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  async clear(): Promise<void> {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(PUSH_KEY);
  },
  async getPushToken(): Promise<string | null> {
    return SecureStore.getItemAsync(PUSH_KEY);
  },
  async setPushToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(PUSH_KEY, token);
  },
  async clearPushToken(): Promise<void> {
    await SecureStore.deleteItemAsync(PUSH_KEY);
  },
};
