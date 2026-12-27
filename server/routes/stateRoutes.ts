/**
 * ============================================================================
 * SECTION: MARKETPLACE STATE REST ROUTES
 * FILE:    server/routes/stateRoutes.ts
 * PURPOSE: Authenticated GET/PUT endpoints syncing Fam2Home catalog, orders, farmers, and workspace data with PostgreSQL.
 * API/ENV: GET /api/state | PUT /api/state (protected by requireAuth)
 * EDIT:    Add fine-grained per-entity routes (/api/products, /api/orders) here as the app grows.
 * ============================================================================
 */
import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { loadMarketplaceState, saveMarketplaceState } from '../services/stateService.ts';

export const stateRouter = Router();

stateRouter.get('/', requireAuth, async (_req: AuthenticatedRequest, res) => {
  try {
    const result = await loadMarketplaceState();
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load data.';
    res.status(500).json({ error: message });
  }
});

stateRouter.put('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const payload = req.body?.payload;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    res.status(400).json({ error: 'Invalid marketplace state payload.' });
    return;
  }

  try {
    const result = await saveMarketplaceState(
      payload as Record<string, unknown>,
      req.auth?.session.email,
    );
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save data.';
    res.status(500).json({ error: message });
  }
});
