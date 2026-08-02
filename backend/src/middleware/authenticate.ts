import type { RequestHandler } from 'express';

import type { ITokenService } from '../interfaces/service.interface.js';
import { UnauthorizedError } from '../utils/api-error.js';

const BEARER_PREFIX = 'Bearer ';

/**
 * Verifies the JWT access token and attaches the authenticated user to
 * `req.user`. Uses constructor-injected TokenService so the middleware is
 * fully testable.
 */
export function authenticate(tokenService: ITokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;

    if (!header || !header.startsWith(BEARER_PREFIX)) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    const token = header.slice(BEARER_PREFIX.length).trim();
    if (!token) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    try {
      req.user = tokenService.verifyAccessToken(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}
