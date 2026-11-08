import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  CitizenAccessTokenPayload,
  ICitizenTokenService,
} from "../../../domain/services/ICitizenTokenService.js";
import { UnauthorizedError } from "../../../shared/errors/AppError.js";

declare module "fastify" {
  interface FastifyRequest {
    currentCitizen?: CitizenAccessTokenPayload;
  }
}

export function createCitizenAuthMiddleware(tokens: ICitizenTokenService) {
  return async function citizenAuth(request: FastifyRequest, _reply: FastifyReply) {
    const header = request.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing bearer token");
    }
    const token = header.slice("Bearer ".length);
    request.currentCitizen = tokens.verify(token);
  };
}
