/**
 * ============================================================================
 * SECTION: AI SHOPPING & SUPPORT ASSISTANT ROUTE
 * FILE:    server/routes/assistantRoutes.ts
 * PURPOSE: Exposes POST /api/assistant for grounded multi-turn grocery, order, delivery, and policy Q&A via Gemini.
 * API/ENV: POST /api/assistant (requires server-side GEMINI_API_KEY)
 * EDIT:    Add authentication, rate limiting, or logging middleware here as traffic scales.
 * ============================================================================
 */
import { Router } from 'express';
import { runAssistantChat } from '../services/assistantService.ts';

export const assistantRouter = Router();

assistantRouter.post('/', async (req, res) => {
  const result = await runAssistantChat(req.body ?? {});
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ reply: result.reply });
});
