import type { PrismaClient, Prisma } from "@prisma/client";
import type {
  CreateUBSData,
  FindNearbyParams,
  IUBSRepository,
  UpdateUBSData,
} from "../../../domain/repositories/IUBSRepository.js";
import type { UBS, UBSStock, UBSStockView, UBSWithDistance } from "../../../domain/entities/UBS.js";
import { NotFoundError } from "../../../shared/errors/AppError.js";

function toUBS(row: Prisma.UBSGetPayload<{}>): UBS {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    city: row.city,
    state: row.state,
    zip: row.zip,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    phone: row.phone,
    openingHours: row.openingHours,
    active: row.active,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toStock(row: Prisma.UBSStockGetPayload<{}>): UBSStock {
  return {
    id: row.id,
    ubsId: row.ubsId,
    productId: row.productId,
    quantity: row.quantity,
    updatedAt: row.updatedAt,
  };
}

// Haversine — km between two lat/lng points
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export class PrismaUBSRepository implements IUBSRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<UBS | null> {
    const u = await this.prisma.uBS.findUnique({ where: { id } });
    return u ? toUBS(u) : null;
  }

  async list(): Promise<UBS[]> {
    const rows = await this.prisma.uBS.findMany({ orderBy: { name: "asc" } });
    return rows.map(toUBS);
  }

  async create(data: CreateUBSData): Promise<UBS> {
    const u = await this.prisma.uBS.create({
      data: {
        name: data.name,
        address: data.address,
        city: data.city,
        state: data.state,
        zip: data.zip ?? null,
        latitude: data.latitude,
        longitude: data.longitude,
        phone: data.phone ?? null,
        openingHours: data.openingHours ?? null,
      },
    });
    return toUBS(u);
  }

  async update(id: string, data: UpdateUBSData): Promise<UBS> {
    const u = await this.prisma.uBS.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.state !== undefined ? { state: data.state } : {}),
        ...(data.zip !== undefined ? { zip: data.zip } : {}),
        ...(data.latitude !== undefined ? { latitude: data.latitude } : {}),
        ...(data.longitude !== undefined ? { longitude: data.longitude } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.openingHours !== undefined ? { openingHours: data.openingHours } : {}),
        ...(data.active !== undefined ? { active: data.active } : {}),
      },
    });
    return toUBS(u);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.uBS.delete({ where: { id } });
  }

  async findNearby(params: FindNearbyParams): Promise<UBSWithDistance[]> {
    const { latitude, longitude, radiusKm, productId, onlyInStock, limit } = params;
    // Fetch all active UBS, compute distance in JS (dataset pequeno).
    // Postgres real usaria PostGIS ou fórmula haversine em SQL.
    const rows = await this.prisma.uBS.findMany({
      where: { active: true },
      include: productId
        ? { stocks: { where: { productId } } }
        : undefined,
    });

    const enriched = rows.map((row) => {
      const distanceKm = haversineKm(latitude, longitude, Number(row.latitude), Number(row.longitude));
      const stockRow = (row as unknown as { stocks?: { quantity: number }[] }).stocks;
      const stockQuantity = productId ? stockRow?.[0]?.quantity ?? 0 : undefined;
      return {
        ...toUBS(row),
        distanceKm,
        stockQuantity,
      };
    });

    let out = enriched;
    if (radiusKm !== undefined) out = out.filter((u) => u.distanceKm <= radiusKm);
    if (onlyInStock && productId) out = out.filter((u) => (u.stockQuantity ?? 0) > 0);
    out.sort((a, b) => a.distanceKm - b.distanceKm);
    if (limit) out = out.slice(0, limit);
    return out;
  }

  async listStock(ubsId: string): Promise<UBSStockView[]> {
    const rows = await this.prisma.uBSStock.findMany({
      where: { ubsId },
      include: { ubs: true, product: true },
      orderBy: { product: { name: "asc" } },
    });
    return rows.map((r) => ({
      ubs: toUBS(r.ubs),
      product: {
        id: r.product.id,
        name: r.product.name,
        genericName: r.product.genericName,
        sku: r.product.sku,
      },
      quantity: r.quantity,
      updatedAt: r.updatedAt,
    }));
  }

  async upsertStock(ubsId: string, productId: string, quantity: number): Promise<UBSStock> {
    const s = await this.prisma.uBSStock.upsert({
      where: { ubsId_productId: { ubsId, productId } },
      create: { ubsId, productId, quantity },
      update: { quantity },
    });
    return toStock(s);
  }

  async getStock(ubsId: string, productId: string): Promise<UBSStock | null> {
    const s = await this.prisma.uBSStock.findUnique({
      where: { ubsId_productId: { ubsId, productId } },
    });
    return s ? toStock(s) : null;
  }

  async adjustStock(ubsId: string, productId: string, delta: number): Promise<UBSStock> {
    const cur = await this.prisma.uBSStock.findUnique({
      where: { ubsId_productId: { ubsId, productId } },
    });
    if (!cur) throw new NotFoundError("UBSStock");
    const next = cur.quantity + delta;
    if (next < 0) throw new Error("UBS stock cannot go negative");
    const s = await this.prisma.uBSStock.update({
      where: { ubsId_productId: { ubsId, productId } },
      data: { quantity: next },
    });
    return toStock(s);
  }
}
