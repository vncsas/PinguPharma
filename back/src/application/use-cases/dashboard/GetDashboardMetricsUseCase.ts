import type { PrismaClient } from "@prisma/client";
import type { IProductRepository } from "../../../domain/repositories/IProductRepository.js";

export interface DashboardMetrics {
  today: { dispensationsCount: number };
  dispensationsLast7Days: { date: string; count: number }[];
  latestDispensations: {
    id: string;
    createdAt: Date;
    userName: string;
    patientName: string | null;
    status: string;
  }[];
  lowStockCount: number;
  expiringSoonCount: number;
  pendingTransfers: number;
  criticalStockCount: number;
  expiredBatchesCount: number;
  lossesLast30Days: { quantity: number; totalValue: number };
  topConsumed: { productId: string; productName: string; productSku: string; quantity: number }[];
}

export class GetDashboardMetricsUseCase {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly products: IProductRepository,
  ) {}

  async execute(): Promise<DashboardMetrics> {
    const now = new Date();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);
    const from7 = new Date();
    from7.setDate(now.getDate() - 6);
    from7.setHours(0, 0, 0, 0);
    const from30 = new Date();
    from30.setDate(now.getDate() - 30);

    const [
      dispensationsToday,
      dispensationsSeries,
      latest,
      lowStock,
      expiring,
      pendingTransfers,
      losses,
      topConsumedRows,
      expiredBatches,
    ] = await Promise.all([
      this.prisma.dispensation.count({
        where: { status: "COMPLETED", createdAt: { gte: startOfDay, lt: endOfDay } },
      }),
      this.prisma.dispensation.findMany({
        where: { status: "COMPLETED", createdAt: { gte: from7, lte: now } },
        select: { createdAt: true },
      }),
      this.prisma.dispensation.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          userName: true,
          patientName: true,
          status: true,
        },
      }),
      this.products.countLowStock(),
      this.products.countExpiringSoon(30),
      this.prisma.transfer.count({ where: { status: { in: ["REQUESTED", "SENT"] } } }),
      this.prisma.stockMovement.findMany({
        where: {
          type: { in: ["LOSS_EXPIRED", "LOSS_DAMAGE"] },
          createdAt: { gte: from30 },
        },
      }),
      this.prisma.dispensationItem.groupBy({
        by: ["productId", "productName", "productSku"],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
        where: { dispensation: { status: "COMPLETED" } },
      }),
      this.prisma.batch.count({
        where: { quantity: { gt: 0 }, expiresAt: { lt: now } },
      }),
    ]);

    const byDay = new Map<string, number>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(from7);
      d.setDate(d.getDate() + i);
      byDay.set(d.toISOString().slice(0, 10), 0);
    }
    for (const row of dispensationsSeries) {
      const key = row.createdAt.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + 1);
    }

    const totalLossQuantity = losses.reduce((s, m) => s + Math.abs(m.quantity), 0);

    return {
      today: { dispensationsCount: dispensationsToday },
      dispensationsLast7Days: [...byDay.entries()].map(([date, count]) => ({ date, count })),
      latestDispensations: latest.map((l) => ({
        id: l.id,
        createdAt: l.createdAt,
        userName: l.userName,
        patientName: l.patientName,
        status: l.status,
      })),
      lowStockCount: lowStock,
      expiringSoonCount: expiring,
      pendingTransfers,
      criticalStockCount: lowStock,
      expiredBatchesCount: expiredBatches,
      lossesLast30Days: { quantity: totalLossQuantity, totalValue: 0 },
      topConsumed: topConsumedRows.map((r) => ({
        productId: r.productId,
        productName: r.productName,
        productSku: r.productSku,
        quantity: r._sum.quantity ?? 0,
      })),
    };
  }
}
