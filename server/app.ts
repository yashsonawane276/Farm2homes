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
import { paymentRouter } from './routes/paymentRoutes.ts';
import { stateRouter } from './routes/stateRoutes.ts';

export function createApp(): express.Express {
  const app = express();

  app.use(securityHeaders);
  app.use(express.json({ limit: '2mb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/suggestions', suggestionsRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/state', stateRouter);

  return app;
}
