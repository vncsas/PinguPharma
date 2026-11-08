import type { Citizen } from "../entities/Citizen.js";

export interface CreateCitizenData {
  name: string;
  cpf: string;
  email?: string | null;
  phone?: string | null;
  passwordHash: string;
}

export interface UpdateCitizenData {
  name?: string;
  email?: string | null;
  phone?: string | null;
  passwordHash?: string;
}

export interface ICitizenRepository {
  findById(id: string): Promise<Citizen | null>;
  findByCpf(cpf: string): Promise<Citizen | null>;
  findByEmail(email: string): Promise<Citizen | null>;
  list(params?: { search?: string }): Promise<Citizen[]>;
  create(data: CreateCitizenData): Promise<Citizen>;
  update(id: string, data: UpdateCitizenData): Promise<Citizen>;
  count(): Promise<number>;
}
