import jwt, { type SignOptions } from 'jsonwebtoken';

import { env } from '../config/env.js';
import type { ITokenService } from '../interfaces/service.interface.js';
import type { TokenContext } from '../interfaces/auth.interface.js';
import type { IRefreshTokenRepository } from '../interfaces/repository.interface.js';
import type { AuthenticatedUser } from '../types/index.js';
import { UnauthorizedError } from '../utils/api-error.js';
import { generateSecureToken, hashToken } from '../utils/crypto.js';
import { parseDurationToMs } from '../utils/duration.js';

interface AccessTokenClaims {
  email: string;
  role: string;
}

/**
 * Issues and verifies JWTs (access tokens) and manages opaque rotating
 * refresh tokens.
 *
 * Refresh token flow (OWASP-aligned):
 *  - a 96-hex-char high-entropy token is issued to the client
 *  - only its SHA-256 hash is stored
 *  - on every refresh the old token is revoked and a new one issued (rotation)
 *  - if a revoked token is ever presented again, the whole token family for
 *    that user is revoked (reuse detection)
 */
export class TokenService implements ITokenService {
  constructor(private readonly refreshTokenRepository: IRefreshTokenRepository) {}

  private readonly refreshTtlMs = parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN);

  generateAccessToken(user: { id: string; email: string; role: string }): string {
    return jwt.sign(
      { email: user.email, role: user.role } satisfies AccessTokenClaims,
      env.JWT_ACCESS_SECRET,
      {
        subject: user.id,
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
        expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
      },
    );
  }

  verifyAccessToken(token: string): AuthenticatedUser {
    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
      });

      if (typeof payload === 'string' || !payload.sub || !payload.email) {
        throw new Error('Malformed token payload');
      }

      return {
        id: payload.sub,
        email: payload.email,
        role: (payload.role as AuthenticatedUser['role']) ?? 'USER',
      };
    } catch {
      throw new UnauthorizedError('Invalid or expired access token');
    }
  }

  async createRefreshToken(userId: string, context: TokenContext): Promise<string> {
    const token = generateSecureToken(48);
    await this.refreshTokenRepository.create({
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + this.refreshTtlMs),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
    return token;
  }

  async rotateRefreshToken(
    rawToken: string,
    context: TokenContext,
  ): Promise<{ token: string; userId: string }> {
    if (!rawToken) {
      throw new UnauthorizedError('Refresh token required');
    }

    const stored = await this.refreshTokenRepository.findByHash(hashToken(rawToken));

    if (!stored) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    if (stored.revokedAt) {
      // A rotated token was presented again -> assume theft, kill the family.
      await this.refreshTokenRepository.revokeAllForUser(stored.userId);
      throw new UnauthorizedError('Refresh token reuse detected');
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedError('Refresh token expired');
    }

    const nextToken = generateSecureToken(48);
    const created = await this.refreshTokenRepository.create({
      userId: stored.userId,
      tokenHash: hashToken(nextToken),
      expiresAt: new Date(Date.now() + this.refreshTtlMs),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    await this.refreshTokenRepository.markRevoked(stored.id, created.id);

    return { token: nextToken, userId: stored.userId };
  }

  async revokeRefreshToken(rawToken: string): Promise<void> {
    if (!rawToken) return;
    const stored = await this.refreshTokenRepository.findByHash(hashToken(rawToken));
    if (stored && !stored.revokedAt) {
      await this.refreshTokenRepository.markRevoked(stored.id);
    }
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    await this.refreshTokenRepository.revokeAllForUser(userId);
  }
}
