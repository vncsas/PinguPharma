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
    const watches = await container.useCases.listMyWatchlist.execute(req.currentCitizen!.sub);
    if (watches.length === 0) return reply.send({ items: [] });
    const products = await container.prisma.product.findMany({
      where: { id: { in: watches.map((w) => w.productId) }, active: true },
      include: { ubsStocks: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    const items = watches
      .map((w) => {
        const p = byId.get(w.productId);
        if (!p) return null;
        const availableUbsCount = p.ubsStocks.filter((s) => s.quantity > 0).length;
        const totalUbsQuantity = p.ubsStocks.reduce((sum, s) => sum + s.quantity, 0);
        return {
          id: p.id,
          name: p.name,
          genericName: p.genericName,
          sku: p.sku,
          watchedAt: w.createdAt,
          availableUbsCount,
          totalUbsCount: p.ubsStocks.length,
          totalUbsQuantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    return reply.send({ items });
  });
}
