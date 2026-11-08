import type { IPushTokenRepository } from "../../../domain/repositories/IPushTokenRepository.js";
import type { IStockWatchRepository } from "../../../domain/repositories/IStockWatchRepository.js";
import type { PushPlatform } from "../../../domain/entities/PushToken.js";

export class RegisterPushTokenUseCase {
  constructor(private readonly repo: IPushTokenRepository) {}

  async execute(citizenId: string, token: string, platform: PushPlatform) {
    return this.repo.register(citizenId, token, platform);
  }
}

export class RemovePushTokenUseCase {
  constructor(private readonly repo: IPushTokenRepository) {}

  async execute(token: string) {
    return this.repo.remove(token);
  }
}

export class AddStockWatchUseCase {
  constructor(private readonly repo: IStockWatchRepository) {}

  async execute(citizenId: string, productId: string) {
    return this.repo.add(citizenId, productId);
  }
}

export class RemoveStockWatchUseCase {
  constructor(private readonly repo: IStockWatchRepository) {}

  async execute(citizenId: string, productId: string) {
    return this.repo.remove(citizenId, productId);
  }
}

export class ListMyWatchlistUseCase {
  constructor(private readonly repo: IStockWatchRepository) {}

  async execute(citizenId: string) {
    return this.repo.listByCitizen(citizenId);
  }
}
