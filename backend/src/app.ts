import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { env } from './config/env.js';
import { httpLogger } from './config/logger.js';
import type { Container } from './config/container.js';
import { errorHandler, globalLimiter, notFoundHandler, sanitizeBody } from './middleware/index.js';
import { createRoutes } from './routes/index.js';
import { ForbiddenError } from './utils/api-error.js';

/**
 * Builds the Express application. Kept separate from `server.ts` so tests can
 * construct an app against an injected container without opening a socket.
 */
export function createApp(container: Container): express.Express {
  const app = express();

  // Trust the first hop proxy (load balancer / reverse proxy) for req.ip and
  // secure cookies. Adjust if your infrastructure chains multiple proxies.
  app.set('trust proxy', 1);

  // Security headers (HSTS, X-Content-Type-Options, CSP, ...).
  app.use(helmet());

  // CORS with an explicit allow-list; credentials needed for refresh cookies.
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
        } else {
          callback(new ForbiddenError('Origin not allowed by CORS'));
        }
      },
      credentials: true,
    }),
  );

  // Request-scoped structured logging with correlation ids.
  app.use(httpLogger);

  // Studio camera frames and wardrobe uploads are base64 encoded (up to 2MB each).
  app.use('/api/v1/studio', express.json({ limit: '6mb' }));
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: true, limit: '16kb' }));
  app.use(cookieParser());

  // Defense-in-depth: neutralize stored XSS before validation.
  app.use(sanitizeBody());

  // Coarse API-wide rate limit.
  app.use(globalLimiter);

  app.use('/', createRoutes(container));

  // 404 for unknown routes, then the single global error handler.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
