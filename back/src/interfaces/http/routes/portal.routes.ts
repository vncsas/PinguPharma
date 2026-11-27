import type { FastifyInstance } from "fastify";
import type { Container } from "../../../shared/container/container.js";
import {
  loginCitizenBodySchema,
  nearbyUBSQuerySchema,
  registerCitizenBodySchema,
  searchMedicationsQuerySchema,
} from "../dtos/citizen.dtos.js";
import { createCitizenAuthMiddleware } from "../middlewares/citizen-auth.js";

/**
 * Rotas do portal público do cidadão (não requer login) +
 * autenticação do cidadão (register / login / me).
 */
export async function portalRoutes(app: FastifyInstance, container: Container) {
  app.post("/portal/register", async (req, reply) => {
    const body = registerCitizenBodySchema.parse(req.body);
    const out = await container.useCases.registerCitizen.execute(body);
    return reply.status(201).send(out);
  });

  app.post("/portal/login", async (req, reply) => {
    const body = loginCitizenBodySchema.parse(req.body);
    const out = await container.useCases.loginCitizen.execute(body);
    return reply.send(out);
  });

  app.get("/portal/medications", async (req, reply) => {
    const q = searchMedicationsQuerySchema.parse(req.query);
    const items = await container.useCases.searchMedications.execute(q.q);
    return reply.send({ items });
  });

  app.get("/portal/ubs/nearby", async (req, reply) => {
    const q = nearbyUBSQuerySchema.parse(req.query);
    const items = await container.useCases.findNearbyUBS.execute(q);
    return reply.send({ items });
  });

  app.get("/portal/ubs/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    const ubs = await container.repos.ubsRepo.findById(id);
    if (!ubs) return reply.status(404).send({ error: "NOT_FOUND" });
    const stock = await container.repos.ubsRepo.listStock(id);
    return reply.send({
      ubs,
      stock: stock.map((s) => ({
        productId: s.product.id,
        productName: s.product.name,
        quantity: s.quantity,
      })),
    });
  });

  // Autenticado — cidadão
  const citizenAuth = createCitizenAuthMiddleware(container.services.citizenTokenService);

  app.get("/portal/me", { preHandler: citizenAuth }, async (req, reply) => {
    const c = await container.useCases.getCitizen.execute(req.currentCitizen!.sub);
    return reply.send({ citizen: c });
  });
}
