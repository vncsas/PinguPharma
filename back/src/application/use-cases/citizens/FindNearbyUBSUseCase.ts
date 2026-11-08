import type { IUBSRepository } from "../../../domain/repositories/IUBSRepository.js";
import type { UBSWithDistance } from "../../../domain/entities/UBS.js";

export interface FindNearbyInput {
  latitude: number;
  longitude: number;
  productId?: string;
  radiusKm?: number;
  onlyInStock?: boolean;
  limit?: number;
}

export class FindNearbyUBSUseCase {
  constructor(private readonly ubs: IUBSRepository) {}

  async execute(input: FindNearbyInput): Promise<UBSWithDistance[]> {
    return this.ubs.findNearby({
      latitude: input.latitude,
      longitude: input.longitude,
      productId: input.productId,
      radiusKm: input.radiusKm ?? 30,
      onlyInStock: input.onlyInStock ?? false,
      limit: input.limit ?? 20,
    });
  }
}
