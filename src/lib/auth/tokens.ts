import { createHmac, timingSafeEqual } from "node:crypto";
import { sessionSecret } from "@/lib/env";

/**
 * Compact HMAC-signed tokens: `<payload>.<expiresMs>.<sig>`.
 * Used for session cookies and guest report re-download links (30 days).
 */
export function signToken(payload: string, ttlMs: number): string {
  const expires = Date.now() + ttlMs;
  const body = `${payload}.${expires}`;
  return `${body}.${hmac(body)}`;
}

export function verifyToken(token: string): string | null {
  const lastDot = token.lastIndexOf(".");
  if (lastDot === -1) return null;
  const body = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  const expected = hmac(body);
  if (sig.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;

  const expDot = body.lastIndexOf(".");
  const expires = Number(body.slice(expDot + 1));
  if (!Number.isFinite(expires) || Date.now() > expires) return null;
  return body.slice(0, expDot);
}

function hmac(input: string): string {
  return createHmac("sha256", sessionSecret()).update(input).digest("base64url");
}
