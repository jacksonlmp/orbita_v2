import { beforeAll, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/db';
import { currentMonthKey, todayISO } from '@/lib/dates';
import { getSummary, listEntries, setBalance } from '../finance';
import {
  addMovement,
  createReserve,
  deleteMovement,
  deleteReserve,
  listReserves,
  updateReserve,
} from '../reserves';

const session = vi.hoisted(() => ({ userId: 'reserve-user' }));

vi.mock('../context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../context')>()),
  currentUserId: () => session.userId,
}));

let categoryId = '';

beforeAll(async () => {
  for (const id of ['reserve-user', 'reserve-other']) {
    await prisma.user.upsert({
      where: { id },
      update: {},
      create: { id, name: id, email: `${id}@orbita.local`, passwordHash: 'x' },
    });
  }
  session.userId = 'reserve-user';
  categoryId = (await prisma.category.create({ data: { name: 'Viagem', color: '#000000' } })).id;
});

const month = currentMonthKey();
const balance = async () => (await getSummary(month)).balanceCents;
const input = () => ({ name: 'Férias', bank: 'Nubank', color: '#22C55E', categoryId, initialCents: 10_000 });
const move = (id: string, kind: 'DEPOSIT' | 'WITHDRAW', amountCents: number) =>
  addMovement(id, { kind, amountCents, date: todayISO() });

describe('reserves', () => {
  it('moves money between the balance and the reserve', async () => {
    await setBalance(100_000);
    const reserve = await createReserve(input());
    expect(await balance()).toBe(100_000);

    const deposited = await move(reserve.id, 'DEPOSIT', 30_000);
    expect(deposited.balanceCents).toBe(40_000);
    expect(await balance()).toBe(70_000);
    const [entry] = await listEntries(month);
    expect(entry).toMatchObject({ description: 'Depósito · Férias', paid: true, reserveId: reserve.id });
    expect(entry.category?.id).toBe(categoryId);

    expect((await move(reserve.id, 'WITHDRAW', 5_000)).balanceCents).toBe(35_000);
    expect(await balance()).toBe(75_000);

    await updateReserve(reserve.id, { ...input(), name: 'Praia', bank: 'Inter' });
    expect((await listEntries(month)).map((item) => item.description).sort()).toEqual([
      'Depósito · Praia',
      'Resgate · Praia',
    ]);

    await deleteReserve(reserve.id);
    expect(await balance()).toBe(100_000);
    expect(await listEntries(month)).toHaveLength(0);
  });

  it('never lets a reserve go negative', async () => {
    const reserve = await createReserve({ ...input(), initialCents: 0 });
    const [deposit] = (await move(reserve.id, 'DEPOSIT', 1_000)).movements;
    await expect(move(reserve.id, 'WITHDRAW', 1_001)).rejects.toThrow();
    await move(reserve.id, 'WITHDRAW', 1_000);
    await expect(deleteMovement(reserve.id, deposit.id)).rejects.toThrow();
  });

  it('hides reserves and categories from other users', async () => {
    const reserve = await createReserve(input());
    session.userId = 'reserve-other';
    expect(await listReserves()).toHaveLength(0);
    await expect(move(reserve.id, 'DEPOSIT', 100)).rejects.toThrow();
    await expect(createReserve(input())).rejects.toThrow();
    await expect(deleteReserve(reserve.id)).rejects.toThrow();
    session.userId = 'reserve-user';
  });
});
