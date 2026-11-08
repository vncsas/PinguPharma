import type { StockWatch } from "../entities/PushToken.js";

export interface IStockWatchRepository {
  add(citizenId: string, productId: string): Promise<StockWatch>;
  remove(citizenId: string, productId: string): Promise<void>;
  listByCitizen(citizenId: string): Promise<StockWatch[]>;
  listCitizensWatching(productId: string): Promise<string[]>;
}
