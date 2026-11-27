import type { PrismaClient, Prisma } from "@prisma/client";
import type {
  CreateReservationData,
  IReservationRepository,
  ListReservationsQuery,
} from "../../../domain/repositories/IReservationRepository.js";
import type {
  Reservation,
  ReservationStatus,
  ReservationView,
} from "../../../domain/entities/Reservation.js";

function toReservation(row: Prisma.ReservationGetPayload<{}>): Reservation {
  return {
    id: row.id,
    code: row.code,
    citizenId: row.citizenId,
    ubsId: row.ubsId,
    productId: row.productId,
    quantity: row.quantity,
    status: row.status as ReservationStatus,
    expiresAt: row.expiresAt,
    fulfilledAt: row.fulfilledAt,
    canceledAt: row.canceledAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

type WithJoins = Prisma.ReservationGetPayload<{
  include: { ubs: true; product: true; citizen: true };
}>;

function toView(row: WithJoins): ReservationView {
  return {
    ...toReservation(row),
    ubsName: row.ubs.name,
    ubsAddress: `${row.ubs.address}, ${row.ubs.city}/${row.ubs.state}`,
    ubsCity: row.ubs.city,
    ubsState: row.ubs.state,
    productName: row.product.name,
    productGenericName: row.product.genericName,
    productSku: row.product.sku,
    citizenName: row.citizen.name,
    citizenCpf: row.citizen.cpf,
  };
}

export class PrismaReservationRepository implements IReservationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Reservation | null> {
    const r = await this.prisma.reservation.findUnique({ where: { id } });
    return r ? toReservation(r) : null;
  }

  async findByIdView(id: string): Promise<ReservationView | null> {
    const r = await this.prisma.reservation.findUnique({
      where: { id },
      include: { ubs: true, product: true, citizen: true },
    });
    return r ? toView(r) : null;
  }

  async findByCode(code: string): Promise<Reservation | null> {
    const r = await this.prisma.reservation.findUnique({ where: { code } });
    return r ? toReservation(r) : null;
  }

  async listView(query: ListReservationsQuery): Promise<ReservationView[]> {
    const rows = await this.prisma.reservation.findMany({
      where: {
        ...(query.citizenId ? { citizenId: query.citizenId } : {}),
        ...(query.ubsId ? { ubsId: query.ubsId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.from || query.to
          ? {
              createdAt: {
                ...(query.from ? { gte: query.from } : {}),
                ...(query.to ? { lte: query.to } : {}),
              },
            }
          : {}),
      },
      include: { ubs: true, product: true, citizen: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toView);
  }

  async create(data: CreateReservationData): Promise<Reservation> {
    const r = await this.prisma.reservation.create({ data });
    return toReservation(r);
  }

  async updateStatus(id: string, status: ReservationStatus, at?: Date): Promise<Reservation> {
    const now = at ?? new Date();
    const data: Prisma.ReservationUpdateInput = { status };
    if (status === "FULFILLED") data.fulfilledAt = now;
    if (status === "CANCELED") data.canceledAt = now;
    const r = await this.prisma.reservation.update({ where: { id }, data });
    return toReservation(r);
  }

  async findExpirable(now: Date): Promise<Reservation[]> {
    const rows = await this.prisma.reservation.findMany({
      where: { status: "PENDING", expiresAt: { lte: now } },
    });
    return rows.map(toReservation);
  }

  async countActiveByCitizen(citizenId: string): Promise<number> {
    return this.prisma.reservation.count({
      where: { citizenId, status: "PENDING" },
    });
  }
}
