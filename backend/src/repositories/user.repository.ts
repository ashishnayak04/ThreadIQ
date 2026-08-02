import type { Prisma, PrismaClient, User } from '@prisma/client';

import type { IUserRepository, UserWithAccounts } from '../interfaces/repository.interface.js';

export class UserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByIdWithRelations(id: string): Promise<UserWithAccounts | null> {
    return this.prisma.user.findUnique({
      where: { id },
      include: { styleProfile: true, accounts: true },
    });
  }

  create(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({ data });
  }

  update(id: string, data: Prisma.UserUpdateInput): Promise<User> {
    return this.prisma.user.update({ where: { id }, data });
  }

  delete(id: string): Promise<User> {
    return this.prisma.user.delete({ where: { id } });
  }

  linkAccount(userId: string, provider: string, providerAccountId: string): Promise<void> {
    return this.prisma.account.create({
      data: { userId, provider, providerAccountId },
    }) as unknown as Promise<void>;
  }
}
