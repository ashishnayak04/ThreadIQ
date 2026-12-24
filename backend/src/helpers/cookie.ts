import type { Response } from 'express';

import { env } from '../config/env.js';
import { parseDurationToMs } from '../utils/duration.js';

/**
 * Refresh tokens are delivered in an httpOnly, SameSite cookie scoped to the
 * `/api/v1/auth` path so the browser only sends them when actually refreshing.
 * The token is also returned in the JSON body for non-browser clients.
 */
const COOKIE_PATH = '/api/v1/auth';

export function setRefreshTokenCookie(res: Response, token: string): void {
  res.cookie(env.REFRESH_TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    path: COOKIE_PATH,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
    maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  });
}

export function clearRefreshTokenCookie(res: Response): void {
  res.clearCookie(env.REFRESH_TOKEN_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    path: COOKIE_PATH,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  });
}
