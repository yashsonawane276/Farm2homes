/**
 * ============================================================================
 * SECTION: AI HEALTHY EATING SUGGESTIONS ROUTE
 * FILE:    server/routes/suggestionsRoutes.ts
 * PURPOSE: Forwards customer nutrition goals and catalog items to the Gemini recommendations service.
 * API/ENV: POST /api/suggestions (requires server-side GEMINI_API_KEY)
 * EDIT:    Add request rate limiting or caching here if traffic grows.
 * ============================================================================
 */
import { Router } from 'express';
import { getHealthyEatingSuggestions } from '../services/suggestionsService.ts';

export const suggestionsRouter = Router();

suggestionsRouter.post('/', async (req, res) => {
  const result = await getHealthyEatingSuggestions(req.body ?? {});
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ suggestions: result.suggestions ?? [] });
});
