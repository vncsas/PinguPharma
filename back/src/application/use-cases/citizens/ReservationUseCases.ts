import type { PrismaClient } from "@prisma/client";
import type { IReservationRepository } from "../../../domain/repositories/IReservationRepository.js";
import type { IUBSRepository } from "../../../domain/repositories/IUBSRepository.js";
import type { Reservation, ReservationView } from "../../../domain/entities/Reservation.js";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../../../shared/errors/AppError.js";

const MAX_ACTIVE_PER_CITIZEN = 5;

function genCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // remove ambíguos
  let out = "";
  for (let i = 0; i < 8; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export interface CreateReservationInput {
  citizenId: string;
  ubsId: string;
  productId: string;
  quantity: number;
}

export class CreateReservationUseCase {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly reservations: IReservationRepository,
    private readonly ubs: IUBSRepository,
    private readonly ttlHours: number,
  ) {}

  async execute(input: CreateReservationInput): Promise<Reservation> {
    if (input.quantity <= 0 || input.quantity > 3) {
      throw new ValidationError("Quantidade deve ser entre 1 e 3 caixas por reserva");
    }
    const active = await this.reservations.countActiveByCitizen(input.citizenId);
    if (active >= MAX_ACTIVE_PER_CITIZEN) {
      throw new ConflictError(`Você já tem ${MAX_ACTIVE_PER_CITIZEN} reservas ativas`);
    }
    const stock = await this.ubs.getStock(input.ubsId, input.productId);
    if (!stock || stock.quantity < input.quantity) {
      throw new ConflictError("Estoque insuficiente para esta UBS");
    }
    const expiresAt = new Date(Date.now() + this.ttlHours * 3600 * 1000);

    // Transação: decrementa estoque + cria reserva
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.uBSStock.update({
        where: { ubsId_productId: { ubsId: input.ubsId, productId: input.productId } },
        data: { quantity: { decrement: input.quantity } },
      });
      if (updated.quantity < 0) throw new ConflictError("Estoque insuficiente");
      let code = genCode();
      // colisão é rara mas trato: tenta 3x
      for (let attempt = 0; attempt < 3; attempt++) {
        const clash = await tx.reservation.findUnique({ where: { code } });
        if (!clash) break;
        code = genCode();
      }
      const r = await tx.reservation.create({
        data: {
          code,
          citizenId: input.citizenId,
          ubsId: input.ubsId,
          productId: input.productId,
          quantity: input.quantity,
          expiresAt,
          status: "PENDING",
        },
      });
      return r as Reservation;
    });
  }
}

export class ListMyReservationsUseCase {
  constructor(private readonly reservations: IReservationRepository) {}

  async execute(citizenId: string): Promise<ReservationView[]> {
    return this.reservations.listView({ citizenId });
  }
}

export class GetReservationUseCase {
  constructor(private readonly reservations: IReservationRepository) {}

  async execute(id: string, citizenId?: string): Promise<ReservationView> {
    const r = await this.reservations.findByIdView(id);
    if (!r) throw new NotFoundError("Reserva");
    if (citizenId && r.citizenId !== citizenId) throw new ForbiddenError();
    return r;
  }
}

export class CancelReservationUseCase {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly reservations: IReservationRepository,
  ) {}

  async execute(id: string, citizenId: string): Promise<Reservation> {
    const r = await this.reservations.findById(id);
    if (!r) throw new NotFoundError("Reserva");
    if (r.citizenId !== citizenId) throw new ForbiddenError();
    if (r.status !== "PENDING") throw new ConflictError("Só reservas pendentes podem ser canceladas");

    return this.prisma.$transaction(async (tx) => {
      await tx.uBSStock.update({
        where: { ubsId_productId: { ubsId: r.ubsId, productId: r.productId } },
        data: { quantity: { increment: r.quantity } },
      });
      const upd = await tx.reservation.update({
        where: { id: r.id },
        data: { status: "CANCELED", canceledAt: new Date() },
      });
      return upd as Reservation;
    });
  }
}

export class ExpireOldReservationsUseCase {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly reservations: IReservationRepository,
  ) {}

  async execute(): Promise<number> {
    const expirable = await this.reservations.findExpirable(new Date());
    if (expirable.length === 0) return 0;
    return this.prisma.$transaction(async (tx) => {
      let count = 0;
      for (const r of expirable) {
        // devolve estoque + marca EXPIRED
        await tx.uBSStock.update({
          where: { ubsId_productId: { ubsId: r.ubsId, productId: r.productId } },
          data: { quantity: { increment: r.quantity } },
        });
        await tx.reservation.update({
          where: { id: r.id },
          data: { status: "EXPIRED" },
        });
        count++;
      }
      return count;
    });
  }
}
