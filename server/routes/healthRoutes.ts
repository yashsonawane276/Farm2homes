/**
 * ============================================================================
 * SECTION: HEALTH CHECK API ROUTE
 * FILE:    server/routes/healthRoutes.ts
 * PURPOSE: JSON heartbeat endpoint with non-sensitive PostgreSQL connectivity ping for Render/uptime monitors.
 * API/ENV: GET /api/health
 * EDIT:    Add additional readiness checks here without exposing secret config or stack traces.
 * ============================================================================
 */
import { sql } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../src/db/index.ts';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  let database: 'connected' | 'unavailable' = 'unavailable';
  try {
    await db.execute(sql`SELECT 1`);
    database = 'connected';
  } catch {
    database = 'unavailable';
  }

  res.status(200).json({
    ok: true,
    service: 'fam2home-api',
    database,
    timestamp: new Date().toISOString(),
  });
});
