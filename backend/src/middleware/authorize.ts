import type { UserRole } from '@prisma/client';
import type { RequestHandler } from 'express';

import { ForbiddenError, UnauthorizedError } from '../utils/api-error.js';

/**
 * Role-based authorization. Must run after `authenticate`.
 * With no roles provided it only requires an authenticated user.
 */
export function authorize(...roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (roles.length > 0 && !roles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient permissions'));
      return;
    }

    next();
  };
}
