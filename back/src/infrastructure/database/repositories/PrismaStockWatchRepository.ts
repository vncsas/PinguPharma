import type { PrismaClient } from "@prisma/client";
import type { IStockWatchRepository } from "../../../domain/repositories/IStockWatchRepository.js";
import type { StockWatch } from "../../../domain/entities/PushToken.js";

export class PrismaStockWatchRepository implements IStockWatchRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async add(citizenId: string, productId: string): Promise<StockWatch> {
    return this.prisma.stockWatch.upsert({
      where: { citizenId_productId: { citizenId, productId } },
      create: { citizenId, productId },
      update: {},
    });
  }

  async remove(citizenId: string, productId: string): Promise<void> {
    await this.prisma.stockWatch.deleteMany({ where: { citizenId, productId } });
  }

  async listByCitizen(citizenId: string): Promise<StockWatch[]> {
    return this.prisma.stockWatch.findMany({ where: { citizenId } });
  }

  async listCitizensWatching(productId: string): Promise<string[]> {
    const rows = await this.prisma.stockWatch.findMany({
      where: { productId },
      select: { citizenId: true },
    });
    return rows.map((r) => r.citizenId);
  }
}
