import type { Gender, AgeGroup, BudgetRange } from '@prisma/client';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface SafeUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  role: string;
  isEmailVerified: boolean;
  createdAt: Date;
}

export interface AuthenticatedSession {
  user: SafeUser;
  tokens: TokenPair;
}

export interface TokenContext {
  ipAddress?: string;
  userAgent?: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface GoogleLoginInput {
  credential: string;
}

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface StyleProfileInput {
  gender: Gender;
  ageGroup: AgeGroup;
  preferredStyles: string[];
  favoriteColors: string[];
  budget: BudgetRange;
  occasionPreferences: string[];
  bodyType?: string | null;
  heightCm?: number | null;
}
