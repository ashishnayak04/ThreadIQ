import { rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';
import type { Request } from 'express';

import { env } from '../config/env.js';
import { RateLimitError } from '../utils/api-error.js';

function buildLimiter(options: {
  windowMs: number;
  limit: number;
  keyGenerator?: (req: Request) => string;
}): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new RateLimitError());
    },
    ...(options.keyGenerator ? { keyGenerator: options.keyGenerator } : {}),
  });
}

/** Coarse API-wide limiter applied to every /api route. */
export const globalLimiter: RateLimitRequestHandler = buildLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
});

/** Stricter limiter for auth endpoints (brute-force protection). */
export const authLimiter: RateLimitRequestHandler = buildLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.AUTH_RATE_LIMIT_MAX,
});

/** Per-user limiter for AI conversation endpoints. */
export const chatLimiter: RateLimitRequestHandler = buildLimiter({
  windowMs: env.CHAT_RATE_LIMIT_WINDOW_MS,
  limit: env.CHAT_RATE_LIMIT_MAX,
  keyGenerator: (req) => req.user?.id ?? req.ip ?? 'anonymous',
});

/** Stricter per-user limiter for try-on job creation (expensive generations). */
export const tryOnLimiter: RateLimitRequestHandler = buildLimiter({
  windowMs: 60 * 1000,
  limit: 6,
  keyGenerator: (req) => req.user?.id ?? req.ip ?? 'anonymous',
});
