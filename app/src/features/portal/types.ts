export type Citizen = {
  id: string;
  name: string;
  cpf: string;
  email: string | null;
  phone: string | null;
};

export type Product = {
  id: string;
  name: string;
  genericName: string | null;
  sku: string;
  description: string | null;
  price: number;
};

export type UBS = {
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
  distanceKm?: number;
};

export type UBSStockItem = {
  productId: string;
  productName: string;
  quantity: number;
};

export type ReservationStatus = "PENDING" | "FULFILLED" | "EXPIRED" | "CANCELED";

export type Reservation = {
  id: string;
  code: string;
  citizenId: string;
  ubsId: string;
  productId: string;
  quantity: number;
  status: ReservationStatus;
  expiresAt: string;
  fulfilledAt: string | null;
  canceledAt: string | null;
  createdAt: string;
  product?: Pick<Product, "id" | "name">;
  ubs?: Pick<UBS, "id" | "name" | "address" | "city">;
};

export type AuthResponse = {
  token: string;
  citizen: Citizen;
};
