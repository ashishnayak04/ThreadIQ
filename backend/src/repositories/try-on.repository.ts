import type { Asset, Prisma, PrismaClient, TryOnJob } from '@prisma/client';

export interface IAssetRepository {
  create(data: Prisma.AssetUncheckedCreateInput): Promise<Asset>;
  findById(id: string): Promise<Asset | null>;
  findByUserIdAndId(userId: string, id: string): Promise<Asset | null>;
  findByStorageKey(storageKey: string): Promise<Asset | null>;
  listByUserAndKind(userId: string, kind: Asset['kind'], take: number): Promise<Asset[]>;
  listAllByUser(userId: string, take: number): Promise<Asset[]>;
  updateStorageKey(id: string, storageKey: string): Promise<Asset>;
  markDeleted(id: string): Promise<Asset>;
  listStalePending(before: Date, take: number): Promise<Asset[]>;
  listDeleted(before: Date, take: number): Promise<Asset[]>;
}

export class AssetRepository implements IAssetRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: Prisma.AssetUncheckedCreateInput): Promise<Asset> {
    return this.prisma.asset.create({ data });
  }

  findById(id: string): Promise<Asset | null> {
    return this.prisma.asset.findUnique({ where: { id } });
  }

  findByUserIdAndId(userId: string, id: string): Promise<Asset | null> {
    return this.prisma.asset.findFirst({ where: { id, userId } });
  }

  findByStorageKey(storageKey: string): Promise<Asset | null> {
    return this.prisma.asset.findUnique({ where: { storageKey } });
  }

  listByUserAndKind(userId: string, kind: Asset['kind'], take: number): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: { userId, kind, status: 'READY', deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  listAllByUser(userId: string, take: number): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  updateStorageKey(id: string, storageKey: string): Promise<Asset> {
    return this.prisma.asset.update({
      where: { id },
      data: { storageKey, status: 'READY' },
    });
  }

  async markDeleted(id: string): Promise<Asset> {
    return this.prisma.asset.update({
      where: { id },
      data: { status: 'DELETED', deletedAt: new Date() },
    });
  }

  listStalePending(before: Date, take: number): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: { status: 'PENDING_UPLOAD', createdAt: { lt: before } },
      take,
    });
  }

  listDeleted(before: Date, take: number): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: { deletedAt: { lt: before }, status: 'DELETED' },
      take,
    });
  }
}

export interface ITryOnJobRepository {
  create(data: Prisma.TryOnJobUncheckedCreateInput): Promise<TryOnJob>;
  findById(id: string): Promise<TryOnJob | null>;
  findByUserIdAndId(userId: string, id: string): Promise<TryOnJob | null>;
  findByUserAndClientRequestId(userId: string, clientRequestId: string): Promise<TryOnJob | null>;
  listByUser(
    userId: string,
    options: { skip: number; take: number; status?: TryOnJob['status'] },
  ): Promise<TryOnJob[]>;
  countByUser(userId: string, status?: TryOnJob['status']): Promise<number>;
  countByUserSince(userId: string, since: Date): Promise<number>;
  update(id: string, data: Prisma.TryOnJobUncheckedUpdateInput): Promise<TryOnJob>;
  updateStatus(
    id: string,
    expected: TryOnJob['status'][],
    data: Prisma.TryOnJobUncheckedUpdateInput,
  ): Promise<TryOnJob | null>;
  delete(id: string): Promise<TryOnJob>;
  listStaleActive(before: Date, take: number): Promise<TryOnJob[]>;
}

export class TryOnJobRepository implements ITryOnJobRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: Prisma.TryOnJobUncheckedCreateInput): Promise<TryOnJob> {
    return this.prisma.tryOnJob.create({ data });
  }

  findById(id: string): Promise<TryOnJob | null> {
    return this.prisma.tryOnJob.findUnique({ where: { id } });
  }

  findByUserIdAndId(userId: string, id: string): Promise<TryOnJob | null> {
    return this.prisma.tryOnJob.findFirst({ where: { id, userId } });
  }

  findByUserAndClientRequestId(userId: string, clientRequestId: string): Promise<TryOnJob | null> {
    return this.prisma.tryOnJob.findFirst({ where: { userId, clientRequestId } });
  }

  listByUser(
    userId: string,
    options: { skip: number; take: number; status?: TryOnJob['status'] },
  ): Promise<TryOnJob[]> {
    return this.prisma.tryOnJob.findMany({
      where: {
        userId,
        ...(options.status ? { status: options.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip: options.skip,
      take: options.take,
    });
  }

  countByUser(userId: string, status?: TryOnJob['status']): Promise<number> {
    return this.prisma.tryOnJob.count({
      where: { userId, ...(status ? { status } : {}) },
    });
  }

  countByUserSince(userId: string, since: Date): Promise<number> {
    return this.prisma.tryOnJob.count({
      where: {
        userId,
        createdAt: { gte: since },
        status: { in: ['PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'TIMED_OUT'] },
      },
    });
  }

  update(id: string, data: Prisma.TryOnJobUncheckedUpdateInput): Promise<TryOnJob> {
    return this.prisma.tryOnJob.update({ where: { id }, data });
  }

  async updateStatus(
    id: string,
    expected: TryOnJob['status'][],
    data: Prisma.TryOnJobUncheckedUpdateInput,
  ): Promise<TryOnJob | null> {
    const result = await this.prisma.tryOnJob.updateMany({
      where: { id, status: { in: expected } },
      data,
    });
    if (result.count === 0) return null;
    return this.findById(id);
  }

  delete(id: string): Promise<TryOnJob> {
    return this.prisma.tryOnJob.delete({ where: { id } });
  }

  listStaleActive(before: Date, take: number): Promise<TryOnJob[]> {
    return this.prisma.tryOnJob.findMany({
      where: {
        status: { in: ['PENDING', 'RUNNING'] },
        createdAt: { lt: before },
      },
      take,
    });
  }
}
