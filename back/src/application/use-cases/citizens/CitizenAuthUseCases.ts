import type { ICitizenRepository } from "../../../domain/repositories/ICitizenRepository.js";
import type { IHasher } from "../../../domain/services/IHasher.js";
import type {
  CitizenTokenResult,
  ICitizenTokenService,
} from "../../../domain/services/ICitizenTokenService.js";
import type { Citizen, PublicCitizen } from "../../../domain/entities/Citizen.js";
import { toPublicCitizen } from "../../../domain/entities/Citizen.js";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../../../shared/errors/AppError.js";

export interface RegisterCitizenInput {
  name: string;
  cpf: string;
  email?: string;
  phone?: string;
  password: string;
}

export interface LoginCitizenInput {
  cpf: string;
  password: string;
}

export interface CitizenAuthOutput {
  citizen: PublicCitizen;
  token: CitizenTokenResult;
}

function normalizeCpf(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 11) throw new ValidationError("CPF deve conter 11 dígitos");
  return digits;
}

export class RegisterCitizenUseCase {
  constructor(
    private readonly citizens: ICitizenRepository,
    private readonly hasher: IHasher,
    private readonly tokens: ICitizenTokenService,
  ) {}

  async execute(input: RegisterCitizenInput): Promise<CitizenAuthOutput> {
    const cpf = normalizeCpf(input.cpf);
    const existing = await this.citizens.findByCpf(cpf);
    if (existing) throw new ConflictError("Já existe cadastro com este CPF");
    if (input.email) {
      const byEmail = await this.citizens.findByEmail(input.email.toLowerCase());
      if (byEmail) throw new ConflictError("Já existe cadastro com este email");
    }
    const passwordHash = await this.hasher.hash(input.password);
    const citizen = await this.citizens.create({
      name: input.name.trim(),
      cpf,
      email: input.email ? input.email.toLowerCase() : null,
      phone: input.phone ?? null,
      passwordHash,
    });
    const token = this.tokens.issue({ id: citizen.id, cpf: citizen.cpf });
    return { citizen: toPublicCitizen(citizen), token };
  }
}

export class LoginCitizenUseCase {
  constructor(
    private readonly citizens: ICitizenRepository,
    private readonly hasher: IHasher,
    private readonly tokens: ICitizenTokenService,
  ) {}

  async execute(input: LoginCitizenInput): Promise<CitizenAuthOutput> {
    const cpf = normalizeCpf(input.cpf);
    const citizen = await this.citizens.findByCpf(cpf);
    if (!citizen) throw new UnauthorizedError("CPF ou senha inválidos");
    const ok = await this.hasher.compare(input.password, citizen.passwordHash);
    if (!ok) throw new UnauthorizedError("CPF ou senha inválidos");
    const token = this.tokens.issue({ id: citizen.id, cpf: citizen.cpf });
    return { citizen: toPublicCitizen(citizen), token };
  }
}

export class GetCitizenUseCase {
  constructor(private readonly citizens: ICitizenRepository) {}

  async execute(id: string): Promise<PublicCitizen> {
    const c = await this.citizens.findById(id);
    if (!c) throw new NotFoundError("Cidadão");
    return toPublicCitizen(c);
  }
}
