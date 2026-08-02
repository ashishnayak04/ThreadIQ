import { z } from 'zod';

import { USER_PASSWORD_MAX_LENGTH, USER_PASSWORD_MIN_LENGTH } from '../constants/index.js';
import type { ValidationSchemas } from '../types/validation.js';
import { paginationQuerySchema } from './common.validator.js';

export const passwordSchema = z
  .string()
  .min(USER_PASSWORD_MIN_LENGTH, `Password must be at least ${USER_PASSWORD_MIN_LENGTH} characters`)
  .max(USER_PASSWORD_MAX_LENGTH, 'Password is too long')
  .refine((value) => /[a-zA-Z]/.test(value), 'Password must contain a letter')
  .refine((value) => /\d/.test(value), 'Password must contain a number');

export const registerSchema: ValidationSchemas = {
  body: z.object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: passwordSchema,
    firstName: z.string().trim().min(1).max(50),
    lastName: z.string().trim().min(1).max(50),
  }),
};

export const loginSchema: ValidationSchemas = {
  body: z.object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z.string().min(1).max(128),
  }),
};

export const googleLoginSchema: ValidationSchemas = {
  body: z.object({
    credential: z.string().min(1, 'Google credential is required'),
  }),
};

export const refreshTokenSchema: ValidationSchemas = {
  body: z.object({
    refreshToken: z.string().min(1).optional(),
  }),
};

export const listRecommendationsSchema: ValidationSchemas = {
  query: paginationQuerySchema,
};

export const recommendationParamsSchema: ValidationSchemas = {
  params: z.object({
    recommendationId: z.string().min(1).max(64),
  }),
};
