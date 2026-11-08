import type { UBS, UBSStock, UBSStockView, UBSWithDistance } from "../entities/UBS.js";

export interface CreateUBSData {
  name: string;
  address: string;
  city: string;
  state: string;
  zip?: string | null;
  latitude: number;
  longitude: number;
  phone?: string | null;
  openingHours?: string | null;
}

export interface UpdateUBSData extends Partial<CreateUBSData> {
  active?: boolean;
}

export interface FindNearbyParams {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  productId?: string;
  onlyInStock?: boolean;
  limit?: number;
}

export interface IUBSRepository {
  findById(id: string): Promise<UBS | null>;
  list(): Promise<UBS[]>;
  create(data: CreateUBSData): Promise<UBS>;
  update(id: string, data: UpdateUBSData): Promise<UBS>;
  delete(id: string): Promise<void>;
  findNearby(params: FindNearbyParams): Promise<UBSWithDistance[]>;
  listStock(ubsId: string): Promise<UBSStockView[]>;
  upsertStock(ubsId: string, productId: string, quantity: number): Promise<UBSStock>;
  getStock(ubsId: string, productId: string): Promise<UBSStock | null>;
  adjustStock(ubsId: string, productId: string, delta: number): Promise<UBSStock>;
}
