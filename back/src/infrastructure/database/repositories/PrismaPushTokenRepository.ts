import type { PrismaClient, Prisma } from "@prisma/client";
import type { IPushTokenRepository } from "../../../domain/repositories/IPushTokenRepository.js";
import type { PushPlatform, PushToken } from "../../../domain/entities/PushToken.js";

function toToken(row: Prisma.PushTokenGetPayload<{}>): PushToken {
  return {
    id: row.id,
    citizenId: row.citizenId,
    token: row.token,
    platform: row.platform as PushPlatform,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class PrismaPushTokenRepository implements IPushTokenRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async register(citizenId: string, token: string, platform: PushPlatform): Promise<PushToken> {
    const r = await this.prisma.pushToken.upsert({
      where: { token },
      create: { citizenId, token, platform },
      update: { citizenId, platform },
    });
    return toToken(r);
  }

  async remove(token: string): Promise<void> {
    await this.prisma.pushToken.deleteMany({ where: { token } });
  }

  async listByCitizen(citizenId: string): Promise<PushToken[]> {
    const rows = await this.prisma.pushToken.findMany({ where: { citizenId } });
    return rows.map(toToken);
  }

  async listByCitizens(citizenIds: string[]): Promise<PushToken[]> {
    if (citizenIds.length === 0) return [];
    const rows = await this.prisma.pushToken.findMany({
      where: { citizenId: { in: citizenIds } },
    });
    return rows.map(toToken);
  }
}
