import { PrismaClient } from '@prisma/client';
import { scopedClient } from '@/server/ownership';
import { runtimeDatabaseUrl } from './database-url';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const baseClient =
  globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: runtimeDatabaseUrl(process.env.DATABASE_URL) });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = baseClient;

export const prisma = scopedClient(baseClient);
