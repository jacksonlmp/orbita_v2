import { prisma } from '@/lib/db';
import { HttpError } from '@/lib/errors';

const WINDOW_MS = 15 * 60_000;

export async function consumeAttempt(key: string, limit: number): Promise<void> {
  const since = new Date(Date.now() - WINDOW_MS);
  await prisma.rateLimit.deleteMany({ where: { key, createdAt: { lt: since } } });
  await prisma.rateLimit.create({ data: { key } });
  if ((await prisma.rateLimit.count({ where: { key } })) > limit) {
    throw new HttpError(
      429,
      'Muitas tentativas',
      'O limite de tentativas foi atingido.',
      'Aguarde 15 minutos.',
    );
  }
}

export const clearAttempts = (key: string) => prisma.rateLimit.deleteMany({ where: { key } });
