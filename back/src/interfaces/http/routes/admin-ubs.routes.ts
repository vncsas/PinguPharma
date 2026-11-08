import type { FastifyInstance } from "fastify";
import type { Container } from "../../../shared/container/container.js";
import {
  createUBSBodySchema,
  fulfillReservationBodySchema,
  updateUBSBodySchema,
  updateUBSStockBodySchema,
} from "../dtos/citizen.dtos.js";
import { createAuthMiddleware, requireRole } from "../middlewares/auth.js";

export async function adminUBSRoutes(app: FastifyInstance, container: Container) {
  const authenticate = createAuthMiddleware(container.services.tokenService);
  const staff = requireRole("ADMIN", "MANAGER");
  const guard = { preHandler: [authenticate, staff] };

  app.get("/admin/ubs", guard, async (_req, reply) => {
    const items = await container.useCases.listUBS.execute();
    return reply.send({ items });
  });

  app.get("/admin/ubs/:id", guard, async (req, reply) => {
    const { id } = req.params as { id: string };
    const ubs = await container.useCases.getUBS.execute(id);
    return reply.send({ ubs });
  });

  app.post("/admin/ubs", guard, async (req, reply) => {
    const body = createUBSBodySchema.parse(req.body);
    const ubs = await container.useCases.createUBS.execute(body);
    return reply.status(201).send({ ubs });
  });

  app.put("/admin/ubs/:id", guard, async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = updateUBSBodySchema.parse(req.body);
    const ubs = await container.useCases.updateUBS.execute(id, body);
    return reply.send({ ubs });
  });

  app.delete("/admin/ubs/:id", guard, async (req, reply) => {
    const { id } = req.params as { id: string };
    await container.useCases.deleteUBS.execute(id);
    return reply.status(204).send();
  });

  app.get("/admin/ubs/:id/stock", guard, async (req, reply) => {
    const { id } = req.params as { id: string };
    const items = await container.useCases.listUBSStock.execute(id);
    return reply.send({ items });
  });

  app.put("/admin/ubs/:id/stock", guard, async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = updateUBSStockBodySchema.parse(req.body);
    const result = await container.useCases.updateUBSStock.execute({
      ubsId: id,
      productId: body.productId,
      quantity: body.quantity,
    });
    return reply.send(result);
  });

  app.get("/admin/citizens", guard, async (req, reply) => {
    const q = (req.query as { search?: string }).search;
    const items = await container.useCases.listCitizens.execute(q);
    return reply.send({ items });
  });

  app.get("/admin/reservations", guard, async (req, reply) => {
    const q = req.query as { status?: string; ubsId?: string };
    const items = await container.useCases.listReservationsAdmin.execute(q);
    return reply.send({ items });
  });

  app.post("/admin/reservations/fulfill", guard, async (req, reply) => {
    const body = fulfillReservationBodySchema.parse(req.body);
    const r = await container.useCases.fulfillReservation.execute(body.code);
    return reply.send({ reservation: r });
  });
}
