import type { PrismaClient } from "@prisma/client";
import type { IReservationRepository } from "../../../domain/repositories/IReservationRepository.js";
import type { Reservation } from "../../../domain/entities/Reservation.js";
import { ConflictError, NotFoundError } from "../../../shared/errors/AppError.js";

export class FulfillReservationUseCase {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly reservations: IReservationRepository,
  ) {}

  async execute(code: string): Promise<Reservation> {
    const r = await this.reservations.findByCode(code.toUpperCase());
    if (!r) throw new NotFoundError("Reserva");
    if (r.status !== "PENDING") throw new ConflictError(`Reserva já está ${r.status}`);
    if (r.expiresAt < new Date()) throw new ConflictError("Reserva expirada");
    const upd = await this.reservations.updateStatus(r.id, "FULFILLED");
    return upd;
  }
}

export class ListReservationsAdminUseCase {
  constructor(private readonly reservations: IReservationRepository) {}

  async execute(query: { status?: string; ubsId?: string }) {
    return this.reservations.listView({
      status: query.status as never,
      ubsId: query.ubsId,
    });
  }
}
