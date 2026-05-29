import { SignJWT, jwtVerify } from "jose";

import { env } from "@/lib/env";

export type SessionTokenPayload = {
  sid: string;
  sub: string;
  bid: string;
  role: string;
};

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

function getSessionSecret() {
  return new TextEncoder().encode(env.SESSION_SECRET);
}

export async function signSessionJwt(payload: SessionTokenPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSessionSecret());
}

export async function verifySessionJwt(token: string) {
  const verified = await jwtVerify(token, getSessionSecret());
  return verified.payload as SessionTokenPayload & { exp: number };
}

export const sessionTtlSeconds = SESSION_TTL_SECONDS;
