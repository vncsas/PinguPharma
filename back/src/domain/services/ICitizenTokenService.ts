export interface CitizenAccessTokenPayload {
  sub: string;
  cpf: string;
  type: "citizen-access";
}

export interface CitizenTokenResult {
  accessToken: string;
  expiresIn: number;
}

export interface ICitizenTokenService {
  issue(citizen: { id: string; cpf: string }): CitizenTokenResult;
  verify(token: string): CitizenAccessTokenPayload;
}
