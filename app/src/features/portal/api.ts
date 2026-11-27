import { api } from "@/lib/api";
import type {
  AuthResponse,
  Citizen,
  Product,
  Reservation,
  UBS,
  UBSStockItem,
} from "./types";

type RawToken = string | { accessToken: string; expiresIn?: number };
type RawAuth = { citizen: Citizen; token: RawToken };

function normalizeAuth(raw: RawAuth): AuthResponse {
  const token = typeof raw.token === "string" ? raw.token : raw.token.accessToken;
  return { token, citizen: raw.citizen };
}

export const portalApi = {
  async register(input: { name: string; cpf: string; email?: string; phone?: string; password: string }) {
    const raw = await api<RawAuth>("/portal/register", { method: "POST", body: input, auth: false });
    return normalizeAuth(raw);
  },

  async login(input: { cpf: string; password: string }) {
    const raw = await api<RawAuth>("/portal/login", { method: "POST", body: input, auth: false });
    return normalizeAuth(raw);
  },

  async me() {
    const r = await api<{ citizen: Citizen }>("/portal/me");
    return r.citizen;
  },

  async listMedications() {
    const r = await api<{ items: any[] }>("/portal/medications");
    return r.items ?? [];
  },

  async searchMedications(search?: string) {
    const term = (search ?? "").trim();
    if (term.length < 2) return [];
    const r = await api<{ items: Product[] }>("/portal/medications", {
      query: { q: term },
    });
    return r.items ?? [];
  },

  async nearbyUBS(input: {
    lat: number;
    lon: number;
    productId?: string;
    radiusKm?: number;
    onlyInStock?: boolean;
    limit?: number;
  }) {
    const r = await api<{ items: UBS[] }>("/portal/ubs/nearby", {
      query: {
        latitude: input.lat,
        longitude: input.lon,
        productId: input.productId,
        radiusKm: input.radiusKm ?? 50,
        onlyInStock: input.onlyInStock,
        limit: input.limit ?? 50,
      },
    });
    return r.items ?? [];
  },

  getUBS(id: string) {
    return api<{ ubs: UBS; stock: UBSStockItem[] }>(`/portal/ubs/${id}`);
  },

  async createReservation(input: { ubsId: string; productId: string; quantity: number }) {
    const r = await api<{ reservation: Reservation }>("/portal/reservations", {
      method: "POST",
      body: input,
    });
    return r.reservation;
  },

  async listReservations(status?: string) {
    const r = await api<{ items: Reservation[] }>("/portal/reservations", { query: { status } });
    return r.items ?? [];
  },

  async getReservation(id: string) {
    const r = await api<{ reservation: Reservation }>(`/portal/reservations/${id}`);
    return r.reservation;
  },

  async cancelReservation(id: string) {
    const r = await api<{ reservation: Reservation }>(`/portal/reservations/${id}/cancel`, {
      method: "POST",
    });
    return r.reservation;
  },

  receiptUrl(id: string) {
    return api<{ url: string }>(`/portal/reservations/${id}/receipt.pdf`).catch(() => ({
      url: `${globalThis.location?.origin ?? ""}/api/v1/portal/reservations/${id}/receipt.pdf`,
    }));
  },

  subscribePush(input: { token: string; platform: "IOS" | "ANDROID" | "WEB" }) {
    return api<{ ok: true }>("/portal/push/subscribe", { method: "POST", body: input });
  },

  unsubscribePush(input: { token: string }) {
    return api<{ ok: true }>("/portal/push/subscribe", { method: "DELETE", body: input });
  },

  addWatchlist(productId: string) {
    return api<{ ok: true }>("/portal/watchlist", { method: "POST", body: { productId } });
  },

  removeWatchlist(productId: string) {
    return api<{ ok: true }>(`/portal/watchlist/${productId}`, { method: "DELETE" });
  },

  async listWatchlist() {
    const r = await api<{ items: Product[] }>("/portal/watchlist");
    return r.items ?? [];
  },
};
