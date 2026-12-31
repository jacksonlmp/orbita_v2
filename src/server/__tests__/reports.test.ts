import { beforeAll, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/db';
import { addMonths, currentMonthKey, dateFor } from '@/lib/dates';
import { getReport } from '../reports';

const session = vi.hoisted(() => ({ userId: 'report-user' }));

vi.mock('../context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../context')>()),
  currentUserId: () => session.userId,
}));

const month = currentMonthKey();

const entry = (description: string, amountCents: number, monthKey = month, type = 'EXPENSE') =>
  prisma.entry.create({
    data: { description, amountCents, type, monthKey, dueDate: dateFor(monthKey, 1), paid: true },
  });

beforeAll(async () => {
  for (const id of ['report-user', 'report-empty']) {
    await prisma.user.upsert({
      where: { id },
      update: {},
      create: { id, name: id, email: `${id}@orbita.local`, passwordHash: 'x' },
    });
  }
  await entry('Salário', 500_000, month, 'INCOME');
  const home = await prisma.category.create({ data: { name: 'Casa', color: '#000000' } });
  const rent = await entry('Aluguel', 150_000);
  await prisma.entry.update({ where: { id: rent.id }, data: { categoryId: home.id } });
  await entry('Mercado', 90_000);
  await entry('Mercado anterior', 100_000, addMonths(month, -1));
  const reserve = await prisma.reserve.create({
    data: { name: 'Férias', bank: 'Nubank', color: '#22C55E', initialCents: 0 },
  });
  await prisma.entry.create({
    data: {
      description: 'Depósito',
      amountCents: 30_000,
      monthKey: month,
      dueDate: dateFor(month, 1),
      paid: true,
      reserveId: reserve.id,
    },
  });
});

describe('monthly report', () => {
  it('summarizes spending without counting reserve deposits as expenses', async () => {
    const report = await getReport(month);
    expect(report).toMatchObject({
      incomeCents: 500_000,
      spentCents: 240_000,
      previousSpentCents: 100_000,
      changePct: 140,
      savedCents: 30_000,
    });
    expect(report.topExpenses.map((item) => item.description)).toEqual(['Aluguel', 'Mercado']);
    expect(report.trend).toHaveLength(6);
    expect(report.insights.map((item) => item.id)).toEqual(['surplus', 'change', 'top-category', 'saved']);
  });

  it('warns about a card invoice that was not paid in full', async () => {
    const card = await prisma.card.create({
      data: { name: 'Nubank', limitCents: 500_000, closingDay: 1, dueDay: 8 },
    });
    const nextMonth = addMonths(month, 1);
    const invoice = await entry('Fatura Nubank', 300_000, nextMonth);
    await prisma.entry.update({
      where: { id: invoice.id },
      data: { cardId: card.id, originalAmountCents: 400_000 },
    });
    const report = await getReport(nextMonth);
    const insight = report.insights.find((item) => item.id === `partial-invoice-${invoice.id}`);
    expect(insight?.title).toBe('Fatura Nubank não foi paga por completo');
    expect(insight?.message).toContain('(25%)');
  });

  it('is empty for a user without entries', async () => {
    session.userId = 'report-empty';
    const report = await getReport(month);
    expect(report).toMatchObject({ spentCents: 0, changePct: null, categories: [], insights: [] });
    session.userId = 'report-user';
  });
});
