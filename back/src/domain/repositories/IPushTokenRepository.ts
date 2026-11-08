import type { PushPlatform, PushToken } from "../entities/PushToken.js";

export interface IPushTokenRepository {
  register(citizenId: string, token: string, platform: PushPlatform): Promise<PushToken>;
  remove(token: string): Promise<void>;
  listByCitizen(citizenId: string): Promise<PushToken[]>;
  listByCitizens(citizenIds: string[]): Promise<PushToken[]>;
}
