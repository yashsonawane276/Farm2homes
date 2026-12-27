/**
 * ============================================================================
 * SECTION: UPI / PAYMENT GATEWAY REST ROUTES
 * FILE:    server/routes/paymentRoutes.ts
 * PURPOSE: Endpoints for PhonePe, Paytm, Google Pay, and UPI QR checkout config, intent creation, and verification.
 * API/ENV: GET /api/payments/config | POST /api/payments/create | POST /api/payments/verify
 * EDIT:    Add provider webhook endpoints (PhonePe S2S callback / Paytm checksum callback) here when going live.
 * ============================================================================
 */
import { Router } from 'express';
import {
  createPaymentIntent,
  getPaymentGatewayConfig,
  verifyPaymentIntent,
} from '../services/paymentService.ts';

export const paymentRouter = Router();

paymentRouter.get('/config', (_req, res) => {
  res.json(getPaymentGatewayConfig());
});

paymentRouter.post('/create', async (req, res) => {
  const result = await createPaymentIntent(req.body ?? {});
  if (!result.ok || !result.data) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(result.status).json(result.data);
});

paymentRouter.post('/verify', async (req, res) => {
  const result = await verifyPaymentIntent(req.body ?? {});
  if (!result.ok || !result.data) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(result.status).json(result.data);
});
