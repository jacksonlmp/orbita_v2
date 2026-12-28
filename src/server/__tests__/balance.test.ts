import { beforeAll, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/db';
import { currentMonthKey } from '@/lib/dates';
import { getSummary, setBalance } from '../finance';

const session = vi.hoisted(() => ({ userId: 'balance-user' }));

vi.mock('../context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../context')>()),
  currentUserId: () => session.userId,
}));

beforeAll(async () => {
  await prisma.user.upsert({
    where: { id: session.userId },
    update: {},
    create: { id: session.userId, name: 'Saldo', email: 'saldo@orbita.local', passwordHash: 'x' },
  });
});

const month = currentMonthKey();
const pay = (amountCents: number) =>
  prisma.entry.create({
    data: {
      type: 'EXPENSE',
      description: 'Conta',
      amountCents,
      dueDate: new Date(`${month}-05T12:00:00Z`),
      monthKey: month,
      paid: true,
    },
  });

describe('balance adjustment', () => {
  it('shows the informed value and keeps discounting what is paid afterwards', async () => {
    await pay(30_000);
    await setBalance(500_000);
    expect((await getSummary(month)).balanceCents).toBe(500_000);
    await pay(10_000);
    expect((await getSummary(month)).balanceCents).toBe(490_000);
  });
});
