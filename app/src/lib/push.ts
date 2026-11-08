import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { portalApi } from "@/features/portal/api";
import { auth } from "@/lib/auth";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerPushToken(): Promise<string | null> {
  if (!Device.isDevice) return null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (status !== "granted") return null;

  const { data: token } = await Notifications.getExpoPushTokenAsync();
  try {
    await portalApi.subscribePush({ token, platform: Platform.OS === "ios" ? "IOS" : "ANDROID" });
    await auth.setPushToken(token);
  } catch {
    // best-effort
  }
  return token;
}

export async function unsubscribePushToken(): Promise<void> {
  const token = await auth.getPushToken();
  if (!token) return;
  try {
    await portalApi.unsubscribePush({ token });
  } catch {
    // best-effort
  } finally {
    await auth.clearPushToken();
  }
}
