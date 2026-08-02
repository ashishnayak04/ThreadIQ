import bcrypt from 'bcryptjs';

import { toSafeUser } from '../helpers/user.mapper.js';
import type { ChangePasswordInput, UpdateProfileInput } from '../interfaces/auth.interface.js';
import type {
  IRefreshTokenRepository,
  IStyleProfileRepository,
  IUserRepository,
} from '../interfaces/repository.interface.js';
import type { IUserService } from '../interfaces/service.interface.js';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../utils/api-error.js';

const BCRYPT_ROUNDS = 12;

interface UserServiceDeps {
  userRepository: IUserRepository;
  styleProfileRepository: IStyleProfileRepository;
  refreshTokenRepository: IRefreshTokenRepository;
}

export class UserService implements IUserService {
  constructor(private readonly deps: UserServiceDeps) {}

  async getProfile(userId: string) {
    const user = await this.deps.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const styleProfile = await this.deps.styleProfileRepository.findByUserId(userId);

    return { user: toSafeUser(user), styleProfile };
  }

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const user = await this.deps.userRepository.update(userId, input);
    return toSafeUser(user);
  }

  async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const user = await this.deps.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    if (!user.passwordHash) {
      throw new BadRequestError('This account uses social login and does not have a password');
    }

    const passwordMatches = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
    await this.deps.userRepository.update(userId, { passwordHash });

    // Force re-authentication on all other sessions after a password change.
    await this.deps.refreshTokenRepository.revokeAllForUser(userId);
  }

  async deleteAccount(userId: string): Promise<void> {
    await this.deps.userRepository.delete(userId);
  }
}
