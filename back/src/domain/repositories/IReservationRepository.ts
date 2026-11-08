import type { Reservation, ReservationStatus, ReservationView } from "../entities/Reservation.js";

export interface CreateReservationData {
  code: string;
  citizenId: string;
  ubsId: string;
  productId: string;
  quantity: number;
  expiresAt: Date;
}

export interface ListReservationsQuery {
  citizenId?: string;
  ubsId?: string;
  status?: ReservationStatus;
  from?: Date;
  to?: Date;
}

export interface IReservationRepository {
  findById(id: string): Promise<Reservation | null>;
  findByIdView(id: string): Promise<ReservationView | null>;
  findByCode(code: string): Promise<Reservation | null>;
  listView(query: ListReservationsQuery): Promise<ReservationView[]>;
  create(data: CreateReservationData): Promise<Reservation>;
  updateStatus(id: string, status: ReservationStatus, at?: Date): Promise<Reservation>;
  findExpirable(now: Date): Promise<Reservation[]>;
  countActiveByCitizen(citizenId: string): Promise<number>;
}
