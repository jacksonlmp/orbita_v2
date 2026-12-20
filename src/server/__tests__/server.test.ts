import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/db';
import { rangeQuerySchema } from '@/lib/validators';
import { createPurchases, deletePurchase } from '../cards';
import { ensureRecurringForMonth, updateEntry } from '../finance';
import { createTask, moveTask, setCompletion, updateTask } from '../todos';
import { createVehicle, listVehicles } from '../vehicles';

async function reset() {
  await prisma.taskCompletion.deleteMany();
  await prisma.task.deleteMany();
  await prisma.cardPurchase.deleteMany();
  await prisma.entry.deleteMany();
  await prisma.recurring.deleteMany();
  await prisma.card.deleteMany();
  await prisma.maintenance.deleteMany();
  await prisma.fuelEntry.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.setting.deleteMany();
}

beforeEach(reset);

const taskInput = (overrides: Partial<Parameters<typeof createTask>[0]> = {}) => ({
  title: 'Tarefa',
  description: null,
  date: '2026-12-21',
  deadline: null,
  priority: 4,
  tagIds: [],
  repeatDays: [],
  ...overrides,
});

describe('recurring entries', () => {
  it('rejects moving a recurring entry to another month', async () => {
    const recurring = await prisma.recurring.create({
      data: {
        type: 'EXPENSE',
        description: 'Aluguel',
        amountCents: 100000,
        dayOfMonth: 10,
        startMonth: '2026-12',
      },
    });
    await ensureRecurringForMonth('2026-12');
    const entry = await prisma.entry.findFirstOrThrow({ where: { recurringId: recurring.id } });

    await expect(updateEntry(entry.id, { dueDate: '2027-01-10' })).rejects.toThrow(/mesmo mês/);
    const moved = await updateEntry(entry.id, { dueDate: '2026-12-15' });
    expect(moved?.monthKey).toBe('2026-12');
    expect(await prisma.entry.count({ where: { recurringId: recurring.id } })).toBe(1);
  });
});

describe('tasks', () => {
  it('keeps completions unique when a recurring task becomes one-off', async () => {
    const id = await createTask(taskInput({ repeatDays: [1, 2, 3, 4, 5], date: '2026-12-14' }));
    await setCompletion(id, '2026-12-14', true);
    await setCompletion(id, '2026-12-15', true);

    await expect(updateTask(id, taskInput({ date: '2026-12-30' }))).resolves.toBe(true);
    expect(await prisma.taskCompletion.count({ where: { taskId: id } })).toBe(2);
  });

  it('moves the completion of a one-off task together with its date', async () => {
    const id = await createTask(taskInput());
    await setCompletion(id, '2026-12-21', true);
    await moveTask(id, '2026-12-25');
    const completion = await prisma.taskCompletion.findFirstOrThrow({ where: { taskId: id } });
    expect(completion.occurrenceDay).toBe('2026-12-25');
  });

  it('refuses to move a recurring task', async () => {
    const id = await createTask(taskInput({ repeatDays: [1] }));
    await expect(moveTask(id, '2026-12-25')).rejects.toThrow(/recorrentes/);
  });
});

describe('card invoices', () => {
  it('blocks purchase changes on a paid invoice', async () => {
    const card = await prisma.card.create({
      data: { name: 'Nubank', brand: 'MASTERCARD', limitCents: 500000, closingDay: 1, dueDay: 8 },
    });
    await createPurchases(card.id, {
      description: 'Compra',
      totalCents: 10000,
      count: 1,
      purchaseDate: '2026-12-10',
    });
    const entry = await prisma.entry.findFirstOrThrow({ where: { cardId: card.id } });
    await prisma.entry.update({ where: { id: entry.id }, data: { paid: true } });

    await expect(
      createPurchases(card.id, {
        description: 'Outra',
        totalCents: 5000,
        count: 1,
        purchaseDate: '2026-12-10',
      }),
    ).rejects.toThrow(/já está paga/);
    const purchase = await prisma.cardPurchase.findFirstOrThrow({ where: { cardId: card.id } });
    await expect(deletePurchase(purchase.id, 'one')).rejects.toThrow(/já está paga/);
    expect((await prisma.entry.findUniqueOrThrow({ where: { id: entry.id } })).amountCents).toBe(10000);
  });
});

describe('vehicles', () => {
  it('adopts orphan records only when the first vehicle is created', async () => {
    await prisma.fuelEntry.create({
      data: { date: new Date('2026-12-01T12:00:00Z'), monthKey: '2026-12', amountCents: 5000 },
    });
    const first = await createVehicle({
      name: 'Carro',
      brand: 'X',
      model: 'Y',
      year: 2020,
      plate: null,
      currentKm: 1000,
    });
    expect((await prisma.fuelEntry.findFirstOrThrow()).vehicleId).toBe(first.id);
    expect((await listVehicles()).vehicles).toHaveLength(1);
  });
});

describe('range validation', () => {
  it('rejects impossible dates and huge ranges', () => {
    expect(rangeQuerySchema.safeParse({ from: '2025-02-31', to: '2025-03-01' }).success).toBe(false);
    expect(rangeQuerySchema.safeParse({ from: '0001-01-01', to: '9999-12-31' }).success).toBe(false);
    expect(rangeQuerySchema.safeParse({ from: '2026-12-10', to: '2026-12-01' }).success).toBe(false);
    expect(rangeQuerySchema.safeParse({ from: '2026-12-01', to: '2026-12-31' }).success).toBe(true);
  });
});
