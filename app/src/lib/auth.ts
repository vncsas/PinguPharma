import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "citizen.jwt";
const PUSH_KEY = "citizen.pushToken";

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
