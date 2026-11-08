export interface UBS {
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
  createdAt: Date;
  updatedAt: Date;
}

export interface UBSStock {
  id: string;
  ubsId: string;
  productId: string;
  quantity: number;
  updatedAt: Date;
}

export interface UBSWithDistance extends UBS {
  distanceKm: number;
  stockQuantity?: number;
}

export interface UBSStockView {
  ubs: UBS;
  product: { id: string; name: string; genericName: string | null; sku: string };
  quantity: number;
  updatedAt: Date;
}
