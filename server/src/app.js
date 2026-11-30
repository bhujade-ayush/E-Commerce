import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import authRoutes from './routes/auth.routes.js';
import orderRoutes from './routes/order.routes.js';
import assistantRoutes from './routes/assistant.routes.js';
import { authLimiter, assistantLimiter } from './middleware/rateLimits.js';
import { apiNotFound, errorHandler } from './middleware/errorHandler.js';

/** Builds the Express app (kept separate from server.js so it's easy to test). */
export function createApp() {
  const app = express();

  // Behind a hosting proxy (Render, Railway…), trust it so rate limits see the real IP.
  if (config.isProduction) app.set('trust proxy', 1);

  // Security headers. The two extra rules allow DummyJSON's images and API,
  // which matters only when this server also serves the built React app.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'https://cdn.dummyjson.com'],
          'connect-src': ["'self'", 'https://dummyjson.com'],
        },
      },
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // ── API ──────────────────────────────────────────────
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/assistant', assistantLimiter, assistantRoutes);
  app.use('/api', apiNotFound);

  // ── Website (production only) ────────────────────────
  // Serve the built React app, and send every other GET to index.html so
  // React Router can handle URLs like /product/12 on a page refresh.
  if (config.clientDist) {
    const dist = path.resolve(config.clientDist);
    app.use(express.static(dist));
    app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(dist, 'index.html')) : next()));
  }

  app.use(errorHandler);
  return app;
}
