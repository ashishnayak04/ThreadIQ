import { z } from 'zod';

import type { ValidationSchemas } from '../types/validation.js';
import { passwordSchema } from './auth.validator.js';

export const updateProfileSchema: ValidationSchemas = {
  body: z
    .object({
      firstName: z.string().trim().min(1).max(50).optional(),
      lastName: z.string().trim().min(1).max(50).optional(),
      avatarUrl: z.string().trim().url().max(500).nullable().optional(),
    })
    .refine((data) => Object.values(data).some((value) => value !== undefined), {
      message: 'At least one field must be provided',
    }),
};

export const changePasswordSchema: ValidationSchemas = {
  body: z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: passwordSchema,
  }),
};
