export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export interface IPushService {
  send(messages: PushMessage[]): Promise<{ sent: number; skipped: number }>;
}
