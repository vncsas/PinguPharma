import type {
  CreateUBSData,
  IUBSRepository,
  UpdateUBSData,
} from "../../../domain/repositories/IUBSRepository.js";
import type { UBS, UBSStockView } from "../../../domain/entities/UBS.js";
import { NotFoundError } from "../../../shared/errors/AppError.js";
import type { IStockWatchRepository } from "../../../domain/repositories/IStockWatchRepository.js";
import type { IPushTokenRepository } from "../../../domain/repositories/IPushTokenRepository.js";
import type { IPushService } from "../../../domain/services/IPushService.js";
import type { PrismaClient } from "@prisma/client";
import { logger } from "../../../shared/logger.js";

export class ListUBSUseCase {
  constructor(private readonly repo: IUBSRepository) {}
  execute(): Promise<UBS[]> {
    return this.repo.list();
  }
}

export class GetUBSUseCase {
  constructor(private readonly repo: IUBSRepository) {}
  async execute(id: string): Promise<UBS> {
    const u = await this.repo.findById(id);
    if (!u) throw new NotFoundError("UBS");
    return u;
  }
}

export class CreateUBSUseCase {
  constructor(private readonly repo: IUBSRepository) {}
  execute(data: CreateUBSData): Promise<UBS> {
    return this.repo.create(data);
  }
}

export class UpdateUBSUseCase {
  constructor(private readonly repo: IUBSRepository) {}
  execute(id: string, data: UpdateUBSData): Promise<UBS> {
    return this.repo.update(id, data);
  }
}

export class DeleteUBSUseCase {
  constructor(private readonly repo: IUBSRepository) {}
  execute(id: string): Promise<void> {
    return this.repo.delete(id);
  }
}

export class ListUBSStockUseCase {
  constructor(private readonly repo: IUBSRepository) {}
  execute(ubsId: string): Promise<UBSStockView[]> {
    return this.repo.listStock(ubsId);
  }
}

export interface UpdateUBSStockInput {
  ubsId: string;
  productId: string;
  quantity: number;
}

/**
 * Atualiza estoque UBS. Se quantidade cresceu, dispara push para:
 * - Citizens com watchlist do produto
 * - Citizens que tiveram reserva EXPIRED do mesmo produto nos últimos 30 dias
 */
export class UpdateUBSStockUseCase {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly ubsRepo: IUBSRepository,
    private readonly watches: IStockWatchRepository,
    private readonly pushRepo: IPushTokenRepository,
    private readonly push: IPushService,
  ) {}

  async execute(input: UpdateUBSStockInput) {
    const before = await this.ubsRepo.getStock(input.ubsId, input.productId);
    const wasEmpty = !before || before.quantity <= 0;
    const stock = await this.ubsRepo.upsertStock(input.ubsId, input.productId, input.quantity);
    const gotStock = stock.quantity > 0;

    // Só dispara push se passou de 0 (ou não existia) para >0
    if (!wasEmpty || !gotStock) return { stock, pushed: 0 };

    try {
      const ubs = await this.ubsRepo.findById(input.ubsId);
      const product = await this.prisma.product.findUnique({ where: { id: input.productId } });
      if (!ubs || !product) return { stock, pushed: 0 };

      const citizenIds = new Set<string>();
      const watchers = await this.watches.listCitizensWatching(input.productId);
      watchers.forEach((id) => citizenIds.add(id));

      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 30);
      const expiredRecent = await this.prisma.reservation.findMany({
        where: {
          productId: input.productId,
          status: "EXPIRED",
          updatedAt: { gte: cutoff },
        },
        select: { citizenId: true },
      });
      expiredRecent.forEach((r) => citizenIds.add(r.citizenId));

      if (citizenIds.size === 0) return { stock, pushed: 0 };

      const tokens = await this.pushRepo.listByCitizens(Array.from(citizenIds));
      if (tokens.length === 0) return { stock, pushed: 0 };

      const messages = tokens.map((t) => ({
        to: t.token,
        title: `${product.name} disponível!`,
        body: `Chegou em ${ubs.name}. Reserve agora antes que acabe.`,
        data: { productId: product.id, ubsId: ubs.id, kind: "STOCK_REFILL" },
      }));
      const result = await this.push.send(messages);
      return { stock, pushed: result.sent };
    } catch (err) {
      logger.error({ err }, "Falha ao enviar push de reposição");
      return { stock, pushed: 0 };
    }
  }
}
