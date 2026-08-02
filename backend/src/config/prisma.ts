/**
 * Prisma client singleton.
 *
 * A single client is shared across the process and re-used for the connection
 * pool. Repositories receive this client (or a substitute in tests) via the
 * dependency injection container.
 */
import { PrismaClient } from '@prisma/client';

import { isProduction } from './env.js';

export const prisma = new PrismaClient({
  log: isProduction ? ['warn', 'error'] : ['warn', 'error'],
});

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
