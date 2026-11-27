import { z } from "zod";

export const cpfSchema = z
  .string()
  .transform((s) => s.replace(/\D/g, ""))
  .refine((s) => s.length === 11, { message: "CPF deve conter 11 dígitos" });

export const registerCitizenBodySchema = z.object({
  name: z.string().min(2).max(120),
  cpf: cpfSchema,
  email: z.string().email().optional(),
  phone: z.string().min(8).max(20).optional(),
  password: z.string().min(6).max(120),
});

export const loginCitizenBodySchema = z.object({
  cpf: cpfSchema,
  password: z.string().min(1),
});

export const searchMedicationsQuerySchema = z.object({
  q: z.string().max(80).optional(),
});

export const nearbyUBSQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  productId: z.string().optional(),
  radiusKm: z.coerce.number().positive().max(2000).optional(),
  onlyInStock: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
});

export const createReservationBodySchema = z.object({
  ubsId: z.string().min(1),
  productId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(3),
});

export const registerPushTokenBodySchema = z.object({
  token: z.string().min(10),
  platform: z.enum(["IOS", "ANDROID", "WEB"]).default("ANDROID"),
});

export const watchlistBodySchema = z.object({
  productId: z.string().min(1),
});

export const createUBSBodySchema = z.object({
  name: z.string().min(2).max(150),
  address: z.string().min(3).max(200),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(3),
  zip: z.string().min(5).max(15).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  phone: z.string().min(6).max(30).optional(),
  openingHours: z.string().max(500).optional(),
});

export const updateUBSBodySchema = createUBSBodySchema.partial().extend({
  active: z.boolean().optional(),
});

export const updateUBSStockBodySchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().min(0),
});

export const fulfillReservationBodySchema = z.object({
  code: z.string().min(4).max(20),
});
