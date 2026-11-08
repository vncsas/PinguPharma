import type { PrismaClient } from "@prisma/client";

export interface MedicationSearchItem {
  id: string;
  name: string;
  genericName: string | null;
  sku: string;
  totalUbsCount: number;
  availableUbsCount: number;
  totalUbsQuantity: number;
}

export class SearchMedicationsUseCase {
  constructor(private readonly prisma: PrismaClient) {}

  async execute(q: string, limit = 20): Promise<MedicationSearchItem[]> {
    const term = q.trim();
    if (term.length < 2) return [];
    const rows = await this.prisma.product.findMany({
      where: {
        active: true,
        OR: [
          { name: { contains: term } },
          { genericName: { contains: term } },
          { sku: { contains: term } },
        ],
      },
      take: limit,
      orderBy: { name: "asc" },
      include: {
        ubsStocks: true,
      },
    });

    return rows.map((p) => {
      const totalUbsCount = p.ubsStocks.length;
      const availableUbsCount = p.ubsStocks.filter((s) => s.quantity > 0).length;
      const totalUbsQuantity = p.ubsStocks.reduce((sum, s) => sum + s.quantity, 0);
      return {
        id: p.id,
        name: p.name,
        genericName: p.genericName,
        sku: p.sku,
        totalUbsCount,
        availableUbsCount,
        totalUbsQuantity,
      };
    });
  }
}
