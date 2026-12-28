/**
 * ============================================================================
 * SECTION: EXPRESS APP & ROUTE REGISTRATION
 * FILE:    server/app.ts
 * PURPOSE: Central factory attaching security headers, rate limits, JSON parser (2mb), optional CORS allowlist, and REST API routers.
 * API/ENV: /api/health, /api/auth, /api/suggestions, /api/assistant, /api/payments, /api/state
 * EDIT:    Register any new backend API router in this file.
 * ============================================================================
 */
import express from 'express';
import { securityHeaders } from './middleware/security.ts';
import { createRateLimiter } from './middleware/rateLimit.ts';
import { healthRouter } from './routes/healthRoutes.ts';
import { authRouter } from './routes/authRoutes.ts';
import { suggestionsRouter } from './routes/suggestionsRoutes.ts';
import { assistantRouter } from './routes/assistantRoutes.ts';
import { paymentRouter } from './routes/paymentRoutes.ts';
import { stateRouter } from './routes/stateRoutes.ts';

export function createApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '2mb' }));

  // Allow cross-origin requests only from explicitly configured frontend origins
  // (e.g. CORS_ORIGIN=https://yashsonawane276.github.io).
  const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (allowedOrigins.length > 0) {
    app.use((req, res, next) => {
      const origin = (req.headers.origin ?? '').replace(/\/+$/, '');
      if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  const authRateLimit = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 30,
    message: 'Too many authentication attempts. Please wait a minute and try again.',
  });

  const aiRateLimit = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 25,
    message: 'Too many AI requests. Please wait a moment before sending another prompt.',
  });

  app.use('/api/health', healthRouter);
  app.use('/api/auth/login', authRateLimit);
  app.use('/api/auth/register', authRateLimit);
  app.use('/api/auth/claim-admin', authRateLimit);
  app.use('/api/auth', authRouter);
  app.use('/api/suggestions', aiRateLimit, suggestionsRouter);
  app.use('/api/assistant', aiRateLimit, assistantRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/state', stateRouter);

  return app;
}
