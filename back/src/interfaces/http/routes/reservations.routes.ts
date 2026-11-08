import type { FastifyInstance } from "fastify";
import type { Container } from "../../../shared/container/container.js";
import { createReservationBodySchema } from "../dtos/citizen.dtos.js";
import { createCitizenAuthMiddleware } from "../middlewares/citizen-auth.js";

export async function reservationsRoutes(app: FastifyInstance, container: Container) {
  const citizenAuth = createCitizenAuthMiddleware(container.services.citizenTokenService);

  app.post("/portal/reservations", { preHandler: citizenAuth }, async (req, reply) => {
    const body = createReservationBodySchema.parse(req.body);
    const r = await container.useCases.createReservation.execute({
      citizenId: req.currentCitizen!.sub,
      ubsId: body.ubsId,
      productId: body.productId,
      quantity: body.quantity,
    });
    return reply.status(201).send({ reservation: r });
  });

  app.get("/portal/reservations", { preHandler: citizenAuth }, async (req, reply) => {
    const items = await container.useCases.listMyReservations.execute(req.currentCitizen!.sub);
    return reply.send({ items });
  });

  app.get("/portal/reservations/:id", { preHandler: citizenAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const r = await container.useCases.getReservation.execute(id, req.currentCitizen!.sub);
    return reply.send({ reservation: r });
  });

  app.post("/portal/reservations/:id/cancel", { preHandler: citizenAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const r = await container.useCases.cancelReservation.execute(id, req.currentCitizen!.sub);
    return reply.send({ reservation: r });
  });

  app.get("/portal/reservations/:id/receipt.pdf", { preHandler: citizenAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const buf = await container.useCases.generateReceipt.execute(id, req.currentCitizen!.sub);
    return reply
      .header("Content-Type", "application/pdf")
      .header("Content-Disposition", `inline; filename="reserva-${id}.pdf"`)
      .send(buf);
  });
}
