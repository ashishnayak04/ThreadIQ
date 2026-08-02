import { z } from 'zod';

import type { ValidationSchemas } from '../types/validation.js';
import { paginationQuerySchema } from './common.validator.js';

const idParam = z.string().min(1).max(64);

export const createSessionSchema: ValidationSchemas = {
  body: z.object({
    title: z.string().trim().min(1).max(120).optional(),
  }),
};

export const sessionParamsSchema: ValidationSchemas = {
  params: z.object({
    sessionId: idParam,
  }),
};

export const updateSessionSchema: ValidationSchemas = {
  params: z.object({
    sessionId: idParam,
  }),
  body: z.object({
    title: z.string().trim().min(1).max(120),
  }),
};

export const sendMessageSchema: ValidationSchemas = {
  params: z.object({
    sessionId: idParam,
  }),
  body: z.object({
    content: z.string().trim().min(1).max(2000),
    clientMessageId: z.string().min(8).max(64).optional(),
  }),
};

export const listMessagesSchema: ValidationSchemas = {
  params: z.object({
    sessionId: idParam,
  }),
  query: paginationQuerySchema,
};
