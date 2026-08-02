import type { StyleProfileInput } from '../interfaces/auth.interface.js';
import type { IStyleProfileRepository } from '../interfaces/repository.interface.js';
import type { IStyleProfileService } from '../interfaces/service.interface.js';
import { NotFoundError } from '../utils/api-error.js';

interface StyleProfileServiceDeps {
  styleProfileRepository: IStyleProfileRepository;
}

export class StyleProfileService implements IStyleProfileService {
  constructor(private readonly deps: StyleProfileServiceDeps) {}

  get(userId: string) {
    return this.deps.styleProfileRepository.findByUserId(userId);
  }

  upsert(userId: string, input: StyleProfileInput) {
    return this.deps.styleProfileRepository.upsert(userId, {
      ...input,
      userId,
    });
  }

  async remove(userId: string): Promise<void> {
    const existing = await this.deps.styleProfileRepository.findByUserId(userId);
    if (!existing) {
      throw new NotFoundError('Style profile not found');
    }
    await this.deps.styleProfileRepository.delete(userId);
  }
}
