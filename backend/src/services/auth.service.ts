import type { User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';

import { env } from '../config/env.js';
import { toSafeUser } from '../helpers/user.mapper.js';
import type { TokenContext } from '../interfaces/auth.interface.js';
import type { IUserRepository } from '../interfaces/repository.interface.js';
import type { IAuthService, ITokenService } from '../interfaces/service.interface.js';
import {
  ConflictError,
  ForbiddenError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '../utils/api-error.js';

const BCRYPT_ROUNDS = 12;

interface AuthDeps {
  userRepository: IUserRepository;
  tokenService: ITokenService;
}

/**
 * Owns registration, password login, Google OAuth login and token lifecycle.
 * All password hashing happens here (bcrypt); raw credentials never leave
 * this service.
 */
export class AuthService implements IAuthService {
  constructor(private readonly deps: AuthDeps) {}

  async register(
    input: { email: string; password: string; firstName: string; lastName: string },
    context: TokenContext,
  ) {
    const email = input.email.toLowerCase();

    const existing = await this.deps.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    const user = await this.deps.userRepository.create({
      email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
    });

    const tokens = await this.issueTokens(user, context);

    return { user: toSafeUser(user), tokens };
  }

  async login(input: { email: string; password: string }, context: TokenContext) {
    const email = input.email.toLowerCase();

    const user = await this.deps.userRepository.findByEmail(email);
    if (!user || !user.passwordHash) {
      // Same message for "no account" and "wrong password" to avoid user enumeration.
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    this.assertActive(user);

    await this.deps.userRepository.update(user.id, { lastLoginAt: new Date() });

    const tokens = await this.issueTokens(user, context);

    return { user: toSafeUser(user), tokens };
  }

  async loginWithGoogle(input: { credential: string }, context: TokenContext) {
    if (!env.GOOGLE_CLIENT_ID) {
      throw new ServiceUnavailableError('Google login is not configured');
    }

    const payload = await this.verifyGoogleCredential(input.credential);
    if (!payload?.email) {
      throw new UnauthorizedError('Google account has no verified email');
    }

    const email = payload.email.toLowerCase();
    let user = await this.deps.userRepository.findByEmail(email);

    if (!user) {
      user = await this.deps.userRepository.create({
        email,
        firstName: payload.given_name ?? '',
        lastName: payload.family_name ?? '',
        avatarUrl: payload.picture ?? undefined,
        isEmailVerified: payload.email_verified ?? false,
        accounts: {
          create: { provider: 'google', providerAccountId: payload.sub },
        },
      });
    } else {
      // Link the provider to an existing account on first Google login.
      const fullUser = await this.deps.userRepository.findByIdWithRelations(user.id);
      const linked = fullUser?.accounts.some(
        (account) => account.provider === 'google' && account.providerAccountId === payload.sub,
      );
      if (!linked) {
        await this.deps.userRepository.linkAccount(user.id, 'google', payload.sub);
      }
    }

    this.assertActive(user);

    const tokens = await this.issueTokens(user, context);

    return { user: toSafeUser(user), tokens };
  }

  async refresh(rawRefreshToken: string, context: TokenContext) {
    const { token, userId } = await this.deps.tokenService.rotateRefreshToken(
      rawRefreshToken,
      context,
    );

    const user = await this.deps.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('Account no longer exists');
    }
    this.assertActive(user);

    return {
      accessToken: this.deps.tokenService.generateAccessToken(user),
      refreshToken: token,
    };
  }

  async logout(refreshToken: string | undefined, _userId: string): Promise<void> {
    if (refreshToken) {
      await this.deps.tokenService.revokeRefreshToken(refreshToken);
    }
    // The access token remains valid until it expires, which is acceptable for
    // a stateless JWT; clients should also discard it locally.
  }

  private async issueTokens(user: User, context: TokenContext) {
    const refreshToken = await this.deps.tokenService.createRefreshToken(user.id, context);
    const accessToken = this.deps.tokenService.generateAccessToken(user);
    return { accessToken, refreshToken };
  }

  private async verifyGoogleCredential(credential: string) {
    try {
      const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: env.GOOGLE_CLIENT_ID,
      });
      return ticket.getPayload();
    } catch {
      throw new UnauthorizedError('Invalid Google credential');
    }
  }

  private assertActive(user: User): void {
    if (!user.isActive) {
      throw new ForbiddenError('This account has been disabled');
    }
  }
}
