import type { FastifyInstance } from "fastify";
import type { Container } from "../../../shared/container/container.js";
import { registerPushTokenBodySchema, watchlistBodySchema } from "../dtos/citizen.dtos.js";
import { createCitizenAuthMiddleware } from "../middlewares/citizen-auth.js";

export async function pushRoutes(app: FastifyInstance, container: Container) {
  const citizenAuth = createCitizenAuthMiddleware(container.services.citizenTokenService);

  app.post("/portal/push/subscribe", { preHandler: citizenAuth }, async (req, reply) => {
    const body = registerPushTokenBodySchema.parse(req.body);
    const t = await container.useCases.registerPushToken.execute(
      req.currentCitizen!.sub,
      body.token,
      body.platform,
    );
    return reply.status(201).send({ token: t });
  });

  app.delete("/portal/push/subscribe", { preHandler: citizenAuth }, async (req, reply) => {
    const body = registerPushTokenBodySchema.pick({ token: true }).parse(req.body);
    await container.useCases.removePushToken.execute(body.token);
    return reply.status(204).send();
  });

  app.post("/portal/watchlist", { preHandler: citizenAuth }, async (req, reply) => {
    const body = watchlistBodySchema.parse(req.body);
    const w = await container.useCases.addStockWatch.execute(
      req.currentCitizen!.sub,
      body.productId,
    );
    return reply.status(201).send({ watch: w });
  });

  app.delete("/portal/watchlist/:productId", { preHandler: citizenAuth }, async (req, reply) => {
    const { productId } = req.params as { productId: string };
    await container.useCases.removeStockWatch.execute(req.currentCitizen!.sub, productId);
    return reply.status(204).send();
  });

  app.get("/portal/watchlist", { preHandler: citizenAuth }, async (req, reply) => {
    const items = await container.useCases.listMyWatchlist.execute(req.currentCitizen!.sub);
    return reply.send({ items });
  });
}
