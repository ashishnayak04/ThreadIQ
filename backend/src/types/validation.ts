import type { z } from 'zod';

/**
 * Shape of a request-validation schema. Each key maps to the part of the
 * request it validates; values are parsed in the `validate` middleware.
 */
export interface ValidationSchemas {
  body?: z.ZodTypeAny;
  params?: z.ZodTypeAny;
  query?: z.ZodTypeAny;
}
