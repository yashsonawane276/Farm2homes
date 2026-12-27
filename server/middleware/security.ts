/**
 * ============================================================================
 * SECTION: HTTP SECURITY HEADERS MIDDLEWARE
 * FILE:    server/middleware/security.ts
 * PURPOSE: Adds nosniff, Referrer-Policy, and SAMEORIGIN frame headers on every HTTP response.
 * API/ENV: Applied globally in server/app.ts
 * EDIT:    Add or tune CSP / security response headers here before deploying.
 * ============================================================================
 */
import type { NextFunction, Request, Response } from 'express';

export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
}
