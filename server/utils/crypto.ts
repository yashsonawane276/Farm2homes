/**
 * ============================================================================
 * SECTION: CRYPTOGRAPHY & TOKEN HELPERS
 * FILE:    server/utils/crypto.ts
 * PURPOSE: CSPRNG tokens, salted scrypt password hashing, timing-safe comparisons, and HMAC-SHA256 session signatures.
 * API/ENV: Uses SESSION_SECRET from server/config/env.ts
 * EDIT:    Tune scrypt parameters or token signing algorithms carefully here.
 * ============================================================================
 */
import crypto from 'crypto';
import { env } from '../config/env.ts';

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

export function verifyPassword(password: string, salt: string, expectedHashHex: string): boolean {
  const derivedHex = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(derivedHex, 'hex');
  const b = Buffer.from(expectedHashHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function safeCompareString(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export function signSessionId(sessionId: string): string {
  const sig = crypto.createHmac('sha256', env.sessionSecret).update(sessionId).digest('base64url');
  return `${sessionId}.${sig}`;
}

export function verifyAndExtractSessionId(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [sessionId, sig] = parts;
  if (!sessionId || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', env.sessionSecret).update(sessionId).digest('base64url');
  if (!safeCompareString(sig, expectedSig)) return null;
  return sessionId;
}

export function randomToken(byteLength = 24): string {
  return crypto.randomBytes(byteLength).toString('base64url');
}

export function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}
