import type { FastifyInstance } from "fastify";
import type { Container } from "../../../shared/container/container.js";
import { createReservationBodySchema } from "../dtos/citizen.dtos.js";
import { createCitizenAuthMiddleware } from "../middlewares/citizen-auth.js";
import type { Reservation, ReservationView } from "../../../domain/entities/Reservation.js";

function toApiShape(r: ReservationView | Reservation) {
  const base = {
    id: r.id,
    code: r.code,
    citizenId: r.citizenId,
    ubsId: r.ubsId,
    productId: r.productId,
    quantity: r.quantity,
    status: r.status,
    expiresAt: r.expiresAt,
    fulfilledAt: r.fulfilledAt,
    canceledAt: r.canceledAt,
    createdAt: r.createdAt,
  };
  if ("productName" in r) {
    return {
      ...base,
      product: {
        id: r.productId,
        name: r.productName,
        genericName: r.productGenericName,
        sku: r.productSku,
      },
      ubs: {
        id: r.ubsId,
        name: r.ubsName,
        address: r.ubsAddress,
        city: (r as any).ubsCity,
        state: (r as any).ubsState,
      },
    };
  }
  return base;
}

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
    const view = await container.useCases.getReservation.execute(r.id, req.currentCitizen!.sub);
    return reply.status(201).send({ reservation: toApiShape(view) });
  });

  app.get("/portal/reservations", { preHandler: citizenAuth }, async (req, reply) => {
    const items = await container.useCases.listMyReservations.execute(req.currentCitizen!.sub);
    return reply.send({ items: items.map(toApiShape) });
  });

  app.get("/portal/reservations/:id", { preHandler: citizenAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const r = await container.useCases.getReservation.execute(id, req.currentCitizen!.sub);
    return reply.send({ reservation: toApiShape(r) });
  });

  app.post("/portal/reservations/:id/cancel", { preHandler: citizenAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    await container.useCases.cancelReservation.execute(id, req.currentCitizen!.sub);
    const view = await container.useCases.getReservation.execute(id, req.currentCitizen!.sub);
    return reply.send({ reservation: toApiShape(view) });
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
