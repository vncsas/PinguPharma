import type { IReservationRepository } from "../../../domain/repositories/IReservationRepository.js";
import { ForbiddenError, NotFoundError } from "../../../shared/errors/AppError.js";
import { ReceiptPdfService } from "../../../infrastructure/pdf/ReceiptPdfService.js";

export class GenerateReceiptUseCase {
  constructor(
    private readonly reservations: IReservationRepository,
    private readonly pdf: ReceiptPdfService,
  ) {}

  async execute(reservationId: string, citizenId: string): Promise<Buffer> {
    const r = await this.reservations.findByIdView(reservationId);
    if (!r) throw new NotFoundError("Reserva");
    if (r.citizenId !== citizenId) throw new ForbiddenError();
    return this.pdf.generate(r);
  }
}
