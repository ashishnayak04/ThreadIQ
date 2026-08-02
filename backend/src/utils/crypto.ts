import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Cryptography helpers.
 *
 * Refresh tokens are opaque high-entropy random strings delivered to the
 * client. Only their SHA-256 digest is stored, so a database leak never
 * exposes usable tokens. Access tokens are JWTs (see token.service.ts).
 */

export function generateSecureToken(bytes = 48): string {
  return randomBytes(bytes).toString('hex');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Constant-time comparison for sensitive strings. */
export function secureCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
