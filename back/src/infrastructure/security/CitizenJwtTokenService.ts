import jwt, { type SignOptions } from "jsonwebtoken";
import type {
  CitizenAccessTokenPayload,
  CitizenTokenResult,
  ICitizenTokenService,
} from "../../domain/services/ICitizenTokenService.js";
import { UnauthorizedError } from "../../shared/errors/AppError.js";

export class CitizenJwtTokenService implements ICitizenTokenService {
  constructor(
    private readonly secret: string,
    private readonly accessTtl: string,
  ) {}

  issue(citizen: { id: string; cpf: string }): CitizenTokenResult {
    const accessToken = jwt.sign(
      { sub: citizen.id, cpf: citizen.cpf, type: "citizen-access" },
      this.secret,
      { expiresIn: this.accessTtl as SignOptions["expiresIn"] },
    );
    const decoded = jwt.decode(accessToken) as { exp: number; iat: number };
    return { accessToken, expiresIn: decoded.exp - decoded.iat };
  }

  verify(token: string): CitizenAccessTokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as CitizenAccessTokenPayload;
      if (decoded.type !== "citizen-access") throw new Error("wrong-type");
      return decoded;
    } catch {
      throw new UnauthorizedError("Invalid or expired citizen token");
    }
  }
}
