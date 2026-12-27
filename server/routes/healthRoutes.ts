/**
 * ============================================================================
 * SECTION: HEALTH CHECK API ROUTE
 * FILE:    server/routes/healthRoutes.ts
 * PURPOSE: Simple JSON heartbeat endpoint for uptime monitors and deployment checks.
 * API/ENV: GET /api/health
 * EDIT:    Add database ping checks here once a persistent database is connected.
 * ============================================================================
 */
import { Router } from 'express';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'fam2home-api',
    timestamp: new Date().toISOString(),
  });
});
