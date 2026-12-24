import { createHash, randomBytes } from "node:crypto";

/**
 * QR token generation.
 *
 * A token is a URL-safe, cryptographically random, ~180-bit identifier. It is
 * the ONLY credential used for a customer QR link — never internal database ids.
 * We store the raw token in qr_tokens (it IS the credential and must allow a
 * direct unique lookup); the invitation flow stores a hash instead.
 */
export function generateToken(): string {
  return randomBytes(24).toString("base64url");
}

export function generateTokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function buildQrUrl(appUrl: string, outletSlug: string, token: string): string {
  const base = appUrl.replace(/\/+$/, "");
  return `${base}/q/${encodeURIComponent(outletSlug)}/${encodeURIComponent(token)}`;
}

export function isValidTokenFormat(token: string): boolean {
  return /^[A-Za-z0-9_-]{20,80}$/.test(token);
}
