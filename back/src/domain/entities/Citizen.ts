export interface Citizen {
  id: string;
  name: string;
  cpf: string;
  email: string | null;
  phone: string | null;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export type PublicCitizen = Omit<Citizen, "passwordHash">;

export function toPublicCitizen(c: Citizen): PublicCitizen {
  const { passwordHash: _p, ...rest } = c;
  return rest;
}
