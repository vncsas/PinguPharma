import { networkInterfaces } from "node:os";
import { buildApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./shared/logger.js";

function getLanIPs(): string[] {
  const ips: string[] = [];
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === "IPv4" && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

async function main() {
  const app = await buildApp();
  try {
    await app.listen({ port: env.PORT, host: env.HOST });

    const port = env.PORT;
    const lan = getLanIPs();
    const base = `/api/v1`;

    logger.info(`PinguPharma API listening at http://${env.HOST}:${port}`);
    logger.info(`Local:    http://localhost:${port}${base}`);
    for (const ip of lan) {
      logger.info(`Network:  http://${ip}:${port}${base}   <- use este no app/.env`);
    }
    if (lan.length > 0) {
      logger.info(
        `App .env  -> EXPO_PUBLIC_API_BASE_URL=http://${lan[0]}:${port}${base}`
      );
    }
  } catch (err) {
    logger.error(err);
    process.exit(1);
  }
}

main();
