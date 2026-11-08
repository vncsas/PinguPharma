export type PushPlatform = "IOS" | "ANDROID" | "WEB";

export interface PushToken {
  id: string;
  citizenId: string;
  token: string;
  platform: PushPlatform;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockWatch {
  id: string;
  citizenId: string;
  productId: string;
  createdAt: Date;
}
