export type ReservationStatus = "PENDING" | "FULFILLED" | "EXPIRED" | "CANCELED";

export interface Reservation {
  id: string;
  code: string;
  citizenId: string;
  ubsId: string;
  productId: string;
  quantity: number;
  status: ReservationStatus;
  expiresAt: Date;
  fulfilledAt: Date | null;
  canceledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReservationView extends Reservation {
  ubsName: string;
  ubsAddress: string;
  ubsCity?: string;
  ubsState?: string;
  productName: string;
  productGenericName: string | null;
  productSku: string;
  citizenName?: string;
  citizenCpf?: string;
}
