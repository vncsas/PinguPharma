import type { PrismaClient, Prisma } from "@prisma/client";
import type {
  CreateCitizenData,
  ICitizenRepository,
  UpdateCitizenData,
} from "../../../domain/repositories/ICitizenRepository.js";
import type { Citizen } from "../../../domain/entities/Citizen.js";

function toCitizen(row: Prisma.CitizenGetPayload<{}>): Citizen {
  return {
    id: row.id,
    name: row.name,
    cpf: row.cpf,
    email: row.email,
    phone: row.phone,
    passwordHash: row.passwordHash,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class PrismaCitizenRepository implements ICitizenRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Citizen | null> {
    const c = await this.prisma.citizen.findUnique({ where: { id } });
    return c ? toCitizen(c) : null;
  }

  async findByCpf(cpf: string): Promise<Citizen | null> {
    const c = await this.prisma.citizen.findUnique({ where: { cpf } });
    return c ? toCitizen(c) : null;
  }

  async findByEmail(email: string): Promise<Citizen | null> {
    const c = await this.prisma.citizen.findUnique({ where: { email } });
    return c ? toCitizen(c) : null;
  }

  async list(params: { search?: string } = {}): Promise<Citizen[]> {
    const rows = await this.prisma.citizen.findMany({
      where: params.search
        ? {
            OR: [
              { name: { contains: params.search } },
              { cpf: { contains: params.search } },
              { email: { contains: params.search } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toCitizen);
  }

  async create(data: CreateCitizenData): Promise<Citizen> {
    const c = await this.prisma.citizen.create({
      data: {
        name: data.name,
        cpf: data.cpf,
        email: data.email ?? null,
        phone: data.phone ?? null,
        passwordHash: data.passwordHash,
      },
    });
    return toCitizen(c);
  }

  async update(id: string, data: UpdateCitizenData): Promise<Citizen> {
    const c = await this.prisma.citizen.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.passwordHash !== undefined ? { passwordHash: data.passwordHash } : {}),
      },
    });
    return toCitizen(c);
  }

  async count(): Promise<number> {
    return this.prisma.citizen.count();
  }
}
