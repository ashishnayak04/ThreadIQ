import type { User } from '@prisma/client';

import type { SafeUser } from '../interfaces/auth.interface.js';

/** Strips the password hash and other sensitive fields before returning a user to the client. */
export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
  };
}
