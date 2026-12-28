/**
 * ============================================================================
 * SECTION: LIGHTWEIGHT IN-MEMORY RATE LIMITER
 * FILE:    server/middleware/rateLimit.ts
 * PURPOSE: Protects auth and AI proxy endpoints against brute-force and accidental request bursts with clean HTTP 429 JSON responses.
 * API/ENV: Applied selectively in server/app.ts (no external dependencies).
 * EDIT:    Tune windowMs or maxRequests per route group if traffic grows.
 * ============================================================================
 */
import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message?: string;
}) {
  const buckets = new Map<string, Bucket>();
  const message =
    options.message ?? 'Too many requests. Please wait a moment and try again.';

  // Periodically prune expired entries to keep memory bounded.
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }, Math.max(options.windowMs, 60_000));
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req: Request, res: Response, next: NextFunction): void => {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp =
      typeof forwarded === 'string'
        ? forwarded.split(',')[0].trim()
        : req.socket.remoteAddress || 'unknown';
    const key = `${rawIp}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: message });
      return;
    }

    existing.count += 1;
    next();
  };
}
