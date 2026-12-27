/**
 * ============================================================================
 * SECTION: AUTH MIDDLEWARE (BEARER SESSION & FIREBASE ID TOKEN GUARD)
 * FILE:    server/middleware/auth.ts
 * PURPOSE: Extracts Authorization: Bearer tokens, resolves PostgreSQL sessions or Firebase ID tokens, and blocks unauthorized access.
 * API/ENV: Used by /api/auth/me, /api/auth/logout, and /api/state routes.
 * EDIT:    Attach `requireAuth` middleware to any protected backend route.
 * ============================================================================
 */
import type { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../../src/lib/firebase-admin.ts';
import { resolveSessionFromToken, type ActiveSession } from '../services/authService.ts';

export interface AuthenticatedRequest extends Request {
  auth?: {
    sessionId: string;
    session: ActiveSession;
  };
}

export function getBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export async function getAuthenticatedSession(
  req: Request,
): Promise<{ sessionId: string; session: ActiveSession } | null> {
  const token = getBearerToken(req);
  if (!token) return null;
  const dbSession = await resolveSessionFromToken(token);
  if (dbSession) return dbSession;

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      sessionId: `firebase:${decoded.uid}`,
      session: {
        userId: decoded.uid,
        role: 'customer',
        name: decoded.name || decoded.email?.split('@')[0] || 'Fam2Home Member',
        email: decoded.email || '',
        expiresAt: decoded.exp * 1000,
      },
    };
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const auth = await getAuthenticatedSession(req);
  if (!auth) {
    res.status(401).json({ error: 'Not signed in or session expired.' });
    return;
  }
  req.auth = auth;
  next();
}
