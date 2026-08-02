import type { UserRole } from '@prisma/client';

/**
 * Claims attached to the (stateless) JWT access token and made available on
 * `req.user` by the `authenticate` middleware.
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface JwtUserClaims {
  sub: string;
  email: string;
  role: UserRole;
}

export interface JwtPayload extends JwtUserClaims {
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}
