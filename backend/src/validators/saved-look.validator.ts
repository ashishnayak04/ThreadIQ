import { z } from 'zod';

import type { ValidationSchemas } from '../types/validation.js';

export const createSavedLookSchema: ValidationSchemas = {
  params: z.object({
    recommendationId: z.string().min(1).max(64),
  }),
  body: z.object({
    note: z.string().trim().max(500).optional(),
  }),
};

export const savedLookIdParamsSchema: ValidationSchemas = {
  params: z.object({
    savedLookId: z.string().min(1).max(64),
  }),
};
