import { PrismaClient } from '@prisma/client';

// Reuse a single PrismaClient across hot reloads (node --watch) so we don't
// exhaust the database connection pool by instantiating a new client per reload.
const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'production' ? ['error'] : ['warn', 'error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__prisma = prisma;
}
