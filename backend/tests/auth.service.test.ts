import type { User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { describe, expect, it, vi } from 'vitest';

import type { IUserRepository } from '../src/interfaces/repository.interface.js';
import type { ITokenService } from '../src/interfaces/service.interface.js';
import { AuthService } from '../src/services/auth.service.js';
import { ConflictError, ForbiddenError, UnauthorizedError } from '../src/utils/api-error.js';

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user_1',
    email: 'test@example.com',
    passwordHash: null,
    firstName: 'Test',
    lastName: 'User',
    avatarUrl: null,
    role: 'USER',
    isEmailVerified: false,
    isActive: true,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeTokenService(): ITokenService {
  return {
    generateAccessToken: vi.fn().mockReturnValue('access-token'),
    createRefreshToken: vi.fn().mockResolvedValue('refresh-token'),
    verifyAccessToken: vi.fn(),
    rotateRefreshToken: vi.fn().mockResolvedValue({ token: 'rotated-token', userId: 'user_1' }),
    revokeRefreshToken: vi.fn().mockResolvedValue(undefined),
    revokeAllUserTokens: vi.fn().mockResolvedValue(undefined),
  };
}

function makeRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    findByIdWithRelations: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    linkAccount: vi.fn(),
    ...overrides,
  };
}

const CONTEXT = { ipAddress: '10.0.0.1', userAgent: 'jest' };

describe('AuthService', () => {
  describe('register', () => {
    it('creates a user with a bcrypt-hashed password and issues tokens', async () => {
      const repo = makeRepo({
        findByEmail: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue(makeUser()),
      });
      const tokenService = makeTokenService();
      const service = new AuthService({ userRepository: repo, tokenService });

      const result = await service.register(
        {
          email: 'Test@Example.com',
          password: 'supersecret1',
          firstName: 'Test',
          lastName: 'User',
        },
        CONTEXT,
      );

      const created = vi.mocked(repo.create).mock.calls[0]![0];
      expect(created.email).toBe('test@example.com');
      expect(created.passwordHash).not.toBe('supersecret1');
      expect(await bcrypt.compare('supersecret1', created.passwordHash!)).toBe(true);
      expect(result.user.email).toBe('test@example.com');
      expect(result.tokens.accessToken).toBe('access-token');
      expect(result.tokens.refreshToken).toBe('refresh-token');
      expect(tokenService.createRefreshToken).toHaveBeenCalledWith('user_1', CONTEXT);
    }, 20_000);

    it('rejects a duplicate email', async () => {
      const repo = makeRepo({ findByEmail: vi.fn().mockResolvedValue(makeUser()) });
      const service = new AuthService({ userRepository: repo, tokenService: makeTokenService() });

      await expect(
        service.register(
          { email: 'test@example.com', password: 'supersecret1', firstName: 'A', lastName: 'B' },
          CONTEXT,
        ),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('login', () => {
    it('returns a session for valid credentials', async () => {
      const passwordHash = await bcrypt.hash('correct-password1', 4);
      const repo = makeRepo({
        findByEmail: vi.fn().mockResolvedValue(makeUser({ passwordHash })),
        update: vi.fn().mockResolvedValue(makeUser({ passwordHash })),
      });
      const tokenService = makeTokenService();
      const service = new AuthService({ userRepository: repo, tokenService });

      const result = await service.login(
        { email: 'TEST@EXAMPLE.com', password: 'correct-password1' },
        CONTEXT,
      );

      expect(result.user.id).toBe('user_1');
      expect(repo.update).toHaveBeenCalledWith(
        'user_1',
        expect.objectContaining({ lastLoginAt: expect.any(Date) }),
      );
    });

    it('throws the same error for unknown email and wrong password (no enumeration)', async () => {
      const repo = makeRepo({ findByEmail: vi.fn().mockResolvedValue(null) });
      const service = new AuthService({ userRepository: repo, tokenService: makeTokenService() });

      await expect(
        service.login({ email: 'nobody@example.com', password: 'whatever1' }, CONTEXT),
      ).rejects.toThrow('Invalid email or password');
    });

    it('throws for a wrong password', async () => {
      const repo = makeRepo({
        findByEmail: vi
          .fn()
          .mockResolvedValue(makeUser({ passwordHash: await bcrypt.hash('right1', 4) })),
      });
      const service = new AuthService({ userRepository: repo, tokenService: makeTokenService() });

      await expect(
        service.login({ email: 'test@example.com', password: 'wrong-password1' }, CONTEXT),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('rejects an inactive account', async () => {
      const repo = makeRepo({
        findByEmail: vi
          .fn()
          .mockResolvedValue(
            makeUser({ isActive: false, passwordHash: await bcrypt.hash('correct-password1', 4) }),
          ),
      });
      const service = new AuthService({ userRepository: repo, tokenService: makeTokenService() });

      await expect(
        service.login({ email: 'test@example.com', password: 'correct-password1' }, CONTEXT),
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe('refresh', () => {
    it('rotates the refresh token and issues a fresh access token', async () => {
      const repo = makeRepo({
        findById: vi.fn().mockResolvedValue(makeUser({ passwordHash: await bcrypt.hash('x1', 4) })),
      });
      const tokenService = makeTokenService();
      const service = new AuthService({ userRepository: repo, tokenService });

      const result = await service.refresh('old-refresh-token', CONTEXT);

      expect(tokenService.rotateRefreshToken).toHaveBeenCalledWith('old-refresh-token', CONTEXT);
      expect(result).toEqual({ accessToken: 'access-token', refreshToken: 'rotated-token' });
    });

    it('throws when the account no longer exists', async () => {
      const repo = makeRepo({ findById: vi.fn().mockResolvedValue(null) });
      const service = new AuthService({ userRepository: repo, tokenService: makeTokenService() });

      await expect(service.refresh('old-refresh-token', CONTEXT)).rejects.toThrow(
        UnauthorizedError,
      );
    });
  });

  describe('logout', () => {
    it('revokes the refresh token when one is provided', async () => {
      const tokenService = makeTokenService();
      const service = new AuthService({ userRepository: makeRepo(), tokenService });

      await service.logout('refresh-token', 'user_1');

      expect(tokenService.revokeRefreshToken).toHaveBeenCalledWith('refresh-token');
    });

    it('does nothing when no refresh token is provided', async () => {
      const tokenService = makeTokenService();
      const service = new AuthService({ userRepository: makeRepo(), tokenService });

      await service.logout(undefined, 'user_1');

      expect(tokenService.revokeRefreshToken).not.toHaveBeenCalled();
    });
  });
});
