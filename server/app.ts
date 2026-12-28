/**
 * ============================================================================
 * SECTION: EXPRESS APP & ROUTE REGISTRATION
 * FILE:    server/app.ts
 * PURPOSE: Central factory attaching security headers, JSON parser (2mb), and every REST API router.
 * API/ENV: /api/health, /api/auth, /api/suggestions, /api/payments, /api/state
 * EDIT:    Register any new backend API router in this file.
 * ============================================================================
 */
import express from 'express';
import { securityHeaders } from './middleware/security.ts';
import { healthRouter } from './routes/healthRoutes.ts';
import { authRouter } from './routes/authRoutes.ts';
import { suggestionsRouter } from './routes/suggestionsRoutes.ts';
import { assistantRouter } from './routes/assistantRoutes.ts';
import { paymentRouter } from './routes/paymentRoutes.ts';
import { stateRouter } from './routes/stateRoutes.ts';

export function createApp(): express.Express {
  const app = express();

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

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/suggestions', suggestionsRouter);
  app.use('/api/assistant', assistantRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/state', stateRouter);

  return app;
}
