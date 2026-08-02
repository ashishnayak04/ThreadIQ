import type { Request } from 'express';

import type { TokenContext } from '../interfaces/auth.interface.js';

/** Extracts client context used for audit/metadata on refresh tokens. */
export function extractTokenContext(req: Request): TokenContext {
  const userAgent = req.headers['user-agent'];
  return {
    ipAddress: req.ip,
    userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 300) : undefined,
  };
}
