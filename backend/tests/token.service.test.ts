import type { RefreshToken } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { describe, expect, it, vi } from 'vitest';

import { env } from '../src/config/env.js';
import type { IRefreshTokenRepository } from '../src/interfaces/repository.interface.js';
import { TokenService } from '../src/services/token.service.js';
import { UnauthorizedError } from '../src/utils/api-error.js';
import { hashToken } from '../src/utils/crypto.js';

function makeTokenRow(overrides: Partial<RefreshToken> = {}): RefreshToken {
  return {
    id: 'rt_1',
    userId: 'user_1',
    tokenHash: hashToken('raw-token'),
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    replacedById: null,
    ipAddress: null,
    userAgent: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function makeRepo(overrides: Partial<IRefreshTokenRepository> = {}): IRefreshTokenRepository {
  return {
    create: vi.fn(),
    findByHash: vi.fn(),
    markRevoked: vi.fn(),
    revokeAllForUser: vi.fn(),
    ...overrides,
  };
}

describe('TokenService', () => {
  describe('createRefreshToken', () => {
    it('stores the SHA-256 hash of the token, never the raw token', async () => {
      const repo = makeRepo();
      const service = new TokenService(repo);

      const token = await service.createRefreshToken('user_1', {
        ipAddress: '1.2.3.4',
        userAgent: 'agent/1.0',
      });

      expect(token).toHaveLength(96);
      const create = vi.mocked(repo.create);
      expect(create).toHaveBeenCalledTimes(1);
      const data = create.mock.calls[0]![0];
      expect(data.tokenHash).toBe(hashToken(token));
      expect(data.tokenHash).not.toBe(token);
      expect(data.userId).toBe('user_1');
      expect(data.ipAddress).toBe('1.2.3.4');
      expect(data.userAgent).toBe('agent/1.0');
      expect(new Date(data.expiresAt).getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe('rotateRefreshToken', () => {
    it('throws when the presented token is unknown', async () => {
      const repo = makeRepo({ findByHash: vi.fn().mockResolvedValue(null) });
      const service = new TokenService(repo);

      await expect(service.rotateRefreshToken('unknown-token', {})).rejects.toThrow(
        UnauthorizedError,
      );
      expect(repo.revokeAllForUser).not.toHaveBeenCalled();
    });

    it('revokes the whole token family when a rotated token is reused', async () => {
      const revokeAll = vi.fn().mockResolvedValue({ count: 1 });
      const repo = makeRepo({
        findByHash: vi.fn().mockResolvedValue(makeTokenRow({ revokedAt: new Date() })),
        revokeAllForUser: revokeAll,
      });
      const service = new TokenService(repo);

      await expect(service.rotateRefreshToken('raw-token', {})).rejects.toThrow(
        'Refresh token reuse detected',
      );
      expect(revokeAll).toHaveBeenCalledWith('user_1');
    });

    it('throws when the token has expired', async () => {
      const repo = makeRepo({
        findByHash: vi
          .fn()
          .mockResolvedValue(makeTokenRow({ expiresAt: new Date(Date.now() - 1) })),
      });
      const service = new TokenService(repo);

      await expect(service.rotateRefreshToken('raw-token', {})).rejects.toThrow(
        'Refresh token expired',
      );
    });

    it('rotates the token and revokes the previous one', async () => {
      const create = vi.fn().mockResolvedValue(makeTokenRow({ id: 'rt_2' }));
      const markRevoked = vi.fn();
      const repo = makeRepo({
        findByHash: vi.fn().mockResolvedValue(makeTokenRow()),
        create,
        markRevoked,
      });
      const service = new TokenService(repo);

      const result = await service.rotateRefreshToken('raw-token', { ipAddress: 'ip' });

      expect(result.userId).toBe('user_1');
      expect(result.token).toHaveLength(96);
      expect(markRevoked).toHaveBeenCalledWith('rt_1', 'rt_2');
      expect(vi.mocked(create).mock.calls[0]![0].tokenHash).toBe(hashToken(result.token));
    });
  });

  describe('verifyAccessToken', () => {
    it('returns the authenticated user for a valid token', () => {
      const service = new TokenService(makeRepo());
      const token = jwt.sign({ email: 'a@b.c', role: 'USER' }, env.JWT_ACCESS_SECRET, {
        subject: 'user_1',
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
        expiresIn: '5m',
      });

      expect(service.verifyAccessToken(token)).toEqual({
        id: 'user_1',
        email: 'a@b.c',
        role: 'USER',
      });
    });

    it('throws for an invalid token', () => {
      const service = new TokenService(makeRepo());

      expect(() => service.verifyAccessToken('not-a-jwt')).toThrow(UnauthorizedError);
    });
  });
});
