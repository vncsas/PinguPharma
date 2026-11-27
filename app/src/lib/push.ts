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

export async function scheduleReservationReminder(
  reservationId: string,
  code: string,
  productName: string,
  expiresAt: string,
): Promise<string | null> {
  try {
    const perm = await Notifications.getPermissionsAsync();
    let status = perm.status;
    if (status !== "granted") {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== "granted") return null;

    const expiresMs = new Date(expiresAt).getTime();
    const twoHoursBefore = expiresMs - 2 * 60 * 60 * 1000;
    const now = Date.now();
    if (twoHoursBefore <= now) return null;

    const trigger: Notifications.DateTriggerInput = {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(twoHoursBefore),
    };

    const scheduledId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Retirada próxima",
        body: `Sua reserva ${code} de ${productName} expira em 2h. Não esqueça!`,
        data: { reservationId },
      },
      trigger,
    });
    return scheduledId;
  } catch {
    return null;
  }
}

export async function scheduleDailyDoses(
  medName: string,
  medId: string,
  timesPerDay: number,
): Promise<string[]> {
  try {
    const perm = await Notifications.getPermissionsAsync();
    let status = perm.status;
    if (status !== "granted") {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== "granted") return [];

    const ids: string[] = [];
    const interval = Math.floor(24 / Math.max(1, timesPerDay));
    const hours = new Set<number>();
    for (let i = 0; i < timesPerDay; i++) hours.add((8 + i * interval) % 24);
    for (const hour of [...hours].sort((a, b) => a - b)) {
      const trigger: Notifications.CalendarTriggerInput = {
        type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
        hour,
        minute: 0,
        repeats: true,
      };
      const sid = await Notifications.scheduleNotificationAsync({
        content: {
          title: "Hora do remédio",
          body: `${medName} — tome agora`,
          data: { medId },
        },
        trigger,
      });
      ids.push(sid);
    }
    return ids;
  } catch {
    return [];
  }
}

/**
 * Agenda notif "sua vez está chegando" X min antes da estimativa de ser chamado.
 * ETA = posição na fila * minutos médios por atendimento.
 * Notif dispara `noticeMinBefore` antes do ETA. Se ETA <= noticeMin, agenda em 10s.
 */
export async function scheduleQueueApproachingReminder(
  reservationId: string,
  code: string,
  ubsName: string,
  queuePosition: number,
  opts: { avgMinutesPerCall?: number; noticeMinutesBefore?: number } = {},
): Promise<string | null> {
  try {
    const perm = await Notifications.getPermissionsAsync();
    let status = perm.status;
    if (status !== "granted") {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== "granted") return null;

    const avg = opts.avgMinutesPerCall ?? 5;
    const notice = opts.noticeMinutesBefore ?? 15;
    const etaMinutes = queuePosition * avg;
    const fireInMinutes = Math.max(0.17, etaMinutes - notice);
    const fireAt = new Date(Date.now() + fireInMinutes * 60 * 1000);

    const trigger: Notifications.DateTriggerInput = {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fireAt,
    };

    const sid = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Sua vez está chegando",
        body: `Faltam poucas pessoas na ${ubsName}. Vá até o posto. Reserva ${code}.`,
        data: { reservationId, kind: "queue-approaching" },
      },
      trigger,
    });
    return sid;
  } catch {
    return null;
  }
}

export async function fireTestLocalNotification(): Promise<string | null> {
  try {
    const perm = await Notifications.getPermissionsAsync();
    let status = perm.status;
    if (status !== "granted") {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== "granted") return null;
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: "Notificações funcionando",
        body: "Você vai receber lembretes de retirada e fila por aqui.",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
      } as Notifications.TimeIntervalTriggerInput,
    });
  } catch {
    return null;
  }
}

export async function cancelReminder(scheduledId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(scheduledId);
  } catch {
    // best-effort
  }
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
