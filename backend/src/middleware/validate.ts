import type { RequestHandler } from 'express';

import type { ValidationSchemas } from '../types/validation.js';

/**
 * Validates and replaces `req.body` / `req.params` / `req.query` against Zod
 * schemas. A failed parse throws a ZodError which the global error handler
 * converts into a standardized 422 response.
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as typeof req.params;
      }
      if (schemas.query) {
        Object.defineProperty(req, 'query', {
          value: schemas.query.parse(req.query),
          writable: true,
          configurable: true,
          enumerable: true,
        });
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export type { ValidationSchemas } from '../types/validation.js';
