import type { ICitizenRepository } from "../../../domain/repositories/ICitizenRepository.js";
import type { PublicCitizen } from "../../../domain/entities/Citizen.js";
import { toPublicCitizen } from "../../../domain/entities/Citizen.js";

export class ListCitizensUseCase {
  constructor(private readonly repo: ICitizenRepository) {}

  async execute(search?: string): Promise<PublicCitizen[]> {
    const rows = await this.repo.list({ search });
    return rows.map(toPublicCitizen);
  }
}

export class CountCitizensUseCase {
  constructor(private readonly repo: ICitizenRepository) {}

  execute(): Promise<number> {
    return this.repo.count();
  }
}
