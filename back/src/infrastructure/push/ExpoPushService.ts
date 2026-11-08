import { Expo, type ExpoPushMessage } from "expo-server-sdk";
import type { IPushService, PushMessage } from "../../domain/services/IPushService.js";
import { logger } from "../../shared/logger.js";

export class ExpoPushService implements IPushService {
  private readonly expo = new Expo();

  async send(messages: PushMessage[]): Promise<{ sent: number; skipped: number }> {
    const valid: ExpoPushMessage[] = [];
    let skipped = 0;
    for (const m of messages) {
      if (!Expo.isExpoPushToken(m.to)) {
        skipped++;
        logger.warn({ token: m.to }, "Invalid Expo push token, skipped");
        continue;
      }
      valid.push({
        to: m.to,
        sound: "default",
        title: m.title,
        body: m.body,
        data: m.data,
      });
    }
    if (valid.length === 0) return { sent: 0, skipped };
    const chunks = this.expo.chunkPushNotifications(valid);
    let sent = 0;
    for (const chunk of chunks) {
      try {
        const tickets = await this.expo.sendPushNotificationsAsync(chunk);
        sent += tickets.filter((t) => t.status === "ok").length;
      } catch (err) {
        logger.error({ err }, "Failed to send Expo push chunk");
      }
    }
    return { sent, skipped };
  }
}

// Dev / no-network fallback — apenas loga
export class LoggingPushService implements IPushService {
  async send(messages: PushMessage[]): Promise<{ sent: number; skipped: number }> {
    for (const m of messages) {
      logger.info({ to: m.to, title: m.title, body: m.body, data: m.data }, "PUSH (dev)");
    }
    return { sent: messages.length, skipped: 0 };
  }
}
