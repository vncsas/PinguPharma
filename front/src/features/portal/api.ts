import { apiFetch } from "@/lib/api-client";

export interface CitizenDTO {
  id: string;
  name: string;
  cpf: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
}

export interface UBSDTO {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string | null;
  latitude: number;
  longitude: number;
  phone: string | null;
  openingHours: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UBSStockRow {
  ubs: UBSDTO;
  product: { id: string; name: string; genericName: string | null; sku: string };
  quantity: number;
  updatedAt: string;
}

export interface ReservationView {
  id: string;
  code: string;
  citizenId: string;
  ubsId: string;
  productId: string;
  quantity: number;
  status: "PENDING" | "FULFILLED" | "EXPIRED" | "CANCELED";
  expiresAt: string;
  fulfilledAt: string | null;
  canceledAt: string | null;
  createdAt: string;
  ubsName: string;
  ubsAddress: string;
  productName: string;
  productGenericName: string | null;
  productSku: string;
  citizenName?: string;
  citizenCpf?: string;
}

export interface UBSInput {
  name: string;
  address: string;
  city: string;
  state: string;
  zip?: string;
  latitude: number;
  longitude: number;
  phone?: string;
  openingHours?: string;
}

export const portalApi = {
  listCitizens: (search?: string) =>
    apiFetch<{ items: CitizenDTO[] }>(
      `/admin/citizens${search ? `?search=${encodeURIComponent(search)}` : ""}`,
    ),

  listUBS: () => apiFetch<{ items: UBSDTO[] }>("/admin/ubs"),
  getUBS: (id: string) => apiFetch<{ ubs: UBSDTO }>(`/admin/ubs/${id}`),
  createUBS: (data: UBSInput) =>
    apiFetch<{ ubs: UBSDTO }>("/admin/ubs", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateUBS: (id: string, data: Partial<UBSInput> & { active?: boolean }) =>
    apiFetch<{ ubs: UBSDTO }>(`/admin/ubs/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteUBS: (id: string) =>
    apiFetch<void>(`/admin/ubs/${id}`, { method: "DELETE" }),

  listStock: (ubsId: string) =>
    apiFetch<{ items: UBSStockRow[] }>(`/admin/ubs/${ubsId}/stock`),
  updateStock: (ubsId: string, productId: string, quantity: number) =>
    apiFetch<{ stock: { quantity: number }; pushed: number }>(`/admin/ubs/${ubsId}/stock`, {
      method: "PUT",
      body: JSON.stringify({ productId, quantity }),
    }),

  listReservations: (status?: string) =>
    apiFetch<{ items: ReservationView[] }>(
      `/admin/reservations${status ? `?status=${status}` : ""}`,
    ),
  fulfillReservation: (code: string) =>
    apiFetch<{ reservation: ReservationView }>(`/admin/reservations/fulfill`, {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
};
