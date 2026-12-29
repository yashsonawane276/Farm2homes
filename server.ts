/**
 * ============================================================================
 * SECTION: BACKEND SERVER ENTRYPOINT
 * FILE:    server.ts
 * PURPOSE: Starts the Express API server on port 3000 (Vite dev middleware in dev, dist/ static files in prod).
 * API/ENV: PORT, NODE_ENV (via server/config/env.ts) | Mounts Express app from server/app.ts
 * EDIT:    Change listen host/port logic or static dist/ serving rules here.
 * ============================================================================
 */
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApp } from './server/app.ts';
import { env } from './server/config/env.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function start() {
  const app = createApp();

  if (!env.isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = env.port;
  const HOST = '0.0.0.0';
  app.listen(PORT, HOST, () => {
    console.log(`Fam2Home server listening on port ${PORT} (${HOST})`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
