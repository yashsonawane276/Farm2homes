/**
 * ============================================================================
 * SECTION: VERCEL SERVERLESS EXPRESS ENTRYPOINT
 * FILE:    api/index.ts
 * PURPOSE: Exposes the Express API (server/app.ts) as a Vercel serverless function for all /api/* routes.
 * API/ENV: Reuses all routes, auth, payments, AI suggestions, and PostgreSQL services from server/ and src/db/.
 * EDIT:    Register new API routers in server/app.ts — they automatically work on Vercel and Node.js.
 * ============================================================================
 */
import { createApp } from '../server/app.ts';

const app = createApp();

export default app;
