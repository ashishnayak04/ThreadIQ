import { AgeGroup, BudgetRange, Gender } from '@prisma/client';
import { z } from 'zod';

import type { ValidationSchemas } from '../types/validation.js';

const genderEnum = z.enum(Object.values(Gender) as [string, ...string[]]);
const ageGroupEnum = z.enum(Object.values(AgeGroup) as [string, ...string[]]);
const budgetEnum = z.enum(Object.values(BudgetRange) as [string, ...string[]]);

const stringArray = z.array(z.string().trim().min(1).max(50)).max(20);

export const styleProfileSchema: ValidationSchemas = {
  body: z.object({
    gender: genderEnum,
    ageGroup: ageGroupEnum,
    budget: budgetEnum,
    preferredStyles: stringArray,
    favoriteColors: stringArray,
    occasionPreferences: stringArray,
    bodyType: z.string().trim().max(50).nullable().optional(),
    heightCm: z.number().int().min(80).max(250).nullable().optional(),
  }),
};
