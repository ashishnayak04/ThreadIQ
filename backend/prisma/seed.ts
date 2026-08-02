/**
 * Database seed script (idempotent).
 * Creates an ADMIN user, a demo USER and a demo style profile.
 *
 * Run with: npm run prisma:seed
 */
import 'dotenv/config';

import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const BCRYPT_ROUNDS = 12;

async function main(): Promise<void> {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@threadiq.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Threadiq@123';
  const demoEmail = process.env.SEED_DEMO_EMAIL ?? 'demo@threadiq.local';
  const demoPassword = process.env.SEED_DEMO_PASSWORD ?? 'Threadiq@123';

  if (adminPassword.length < 8 || demoPassword.length < 8) {
    throw new Error('Seed passwords must be at least 8 characters long');
  }

  const adminHash = await bcrypt.hash(adminPassword, BCRYPT_ROUNDS);
  const demoHash = await bcrypt.hash(demoPassword, BCRYPT_ROUNDS);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: adminHash,
      firstName: 'ThreadIQ',
      lastName: 'Admin',
      role: UserRole.ADMIN,
      isEmailVerified: true,
    },
  });

  const demo = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      email: demoEmail,
      passwordHash: demoHash,
      firstName: 'Demo',
      lastName: 'User',
      role: UserRole.USER,
      isEmailVerified: true,
    },
  });

  await prisma.styleProfile.upsert({
    where: { userId: demo.id },
    update: {},
    create: {
      userId: demo.id,
      gender: 'PREFER_NOT_TO_SAY',
      ageGroup: 'AGE_25_34',
      budget: 'MEDIUM',
      preferredStyles: ['Smart Casual', 'Minimalist'],
      favoriteColors: ['Navy Blue', 'White', 'Beige'],
      occasionPreferences: ['Office', 'Casual', 'Wedding'],
    },
  });

  // eslint-disable-next-line no-console
  console.info(`[seed] admin=${admin.email} demo=${demo.email} (password: ${demoPassword})`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    // eslint-disable-next-line no-console
    console.error('[seed] failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
