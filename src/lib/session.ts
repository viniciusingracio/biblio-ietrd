import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "biblio_sessao";
/** O celular fica conectado por 180 dias. */
export const SESSION_DAYS = 180;

export type SessionPayload = { v: number; d: string };

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET precisa ter pelo menos 32 caracteres");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

export async function readSession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.v !== "number" || typeof payload.d !== "string") return null;
    return { v: payload.v, d: payload.d };
  } catch {
    return null;
  }
}
