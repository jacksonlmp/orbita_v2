import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/db';
import { PATCH } from '@/app/api/entries/[id]/route';
import { createInstallments, listEntries, updateEntry } from '../finance';
import { createLoan, getLoanDetail, updateLoan } from '../loans';
import { ensureSystemCategories } from '../system-categories';

const session = vi.hoisted(() => ({ userId: 'extras-user' }));

vi.mock('../context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../context')>()),
  currentUserId: () => session.userId,
}));

vi.mock('../auth/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../auth/session')>()),
  findSession: async () => ({ id: 'session', userId: session.userId }),
}));

beforeAll(async () => {
  await prisma.user.upsert({
    where: { id: session.userId },
    update: {},
    create: { id: session.userId, name: 'Extras', email: 'extras@orbita.local', passwordHash: 'x' },
  });
});

beforeEach(async () => {
  await prisma.entry.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.category.deleteMany();
});

const loan = () =>
  createLoan({
    kind: 'LOAN',
    name: 'Banco',
    principalCents: 100_000,
    interestRate: null,
    paidInstallments: 1,
    installments: 4,
    installmentCents: 30_000,
    firstDueDate: '2027-02-10',
  });

const dates = async (id: string) => (await getLoanDetail(id))!.installments.map((item) => item.dueDate);

describe('advance payment', () => {
  it('records the discount and restores the amount when reopened', async () => {
    const detail = await getLoanDetail(await loan());
    const target = detail!.installments[3];
    const paid = await updateEntry(target.id, { paid: true, paidAmountCents: 28_000 });
    expect([paid!.amountCents, paid!.originalAmountCents]).toEqual([28_000, 30_000]);
    const reopened = await updateEntry(target.id, { paid: false });
    expect([reopened!.amountCents, reopened!.originalAmountCents]).toEqual([30_000, null]);
  });
});

describe('card invoice payment', () => {
  it('keeps the informed amount and restores the invoice total when reopened', async () => {
    const card = await prisma.card.create({
      data: { name: 'Visa', limitCents: 1_000_000, closingDay: 1, dueDay: 10 },
    });
    const invoice = await prisma.entry.create({
      data: {
        description: 'Fatura Visa',
        amountCents: 400_000,
        dueDate: new Date('2027-02-10'),
        monthKey: '2027-02',
        cardId: card.id,
      },
    });
    const paid = await updateEntry(invoice.id, { paid: true, paidAmountCents: 300_000 });
    expect([paid!.amountCents, paid!.originalAmountCents]).toEqual([300_000, 400_000]);
    const reopened = await updateEntry(invoice.id, { paid: false });
    expect([reopened!.amountCents, reopened!.originalAmountCents]).toEqual([400_000, null]);
  });
});

describe('advance payment route', () => {
  it('accepts the paid amount on a loan installment', async () => {
    const detail = await getLoanDetail(await loan());
    const { id } = detail!.installments[3];
    const request = new Request(`http://localhost/api/entries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ paid: true, paidAmountCents: 28_000 }),
    });
    const response = await PATCH(request, { params: Promise.resolve({ id }) });
    expect(response.status).toBe(200);
  });
});

describe('loan due date', () => {
  it('moves only the open installments, forwards or by day', async () => {
    const id = await loan();
    const input = { name: 'Banco', principalCents: 100_000, interestRate: null, installmentCents: 30_000 };
    await updateLoan(id, { ...input, nextDueDate: '2027-03-25' });
    expect(await dates(id)).toEqual(['2027-01-10', '2027-03-25', '2027-04-25', '2027-05-25']);
    await updateLoan(id, { ...input, nextDueDate: '2027-02-28' });
    expect(await dates(id)).toEqual(['2027-01-10', '2027-02-28', '2027-03-28', '2027-04-28']);
    await expect(updateLoan(id, { ...input, nextDueDate: '2027-01-20' })).rejects.toThrow(/parcela já paga/);
  });
});

describe('installment already in progress', () => {
  it('creates the paid installments in the previous months', async () => {
    await createInstallments({
      description: 'Sofá',
      totalCents: 90_000,
      count: 3,
      paidInstallments: 2,
      firstDueDate: '2027-03-05',
    });
    const [january, march] = await Promise.all([listEntries('2027-01'), listEntries('2027-03')]);
    expect([january[0].paid, march[0].paid, march[0].installmentNumber]).toEqual([true, false, 3]);
  });
});

describe('system categories', () => {
  it('classifies loan entries and adopts a category with the same name', async () => {
    const own = await prisma.category.create({ data: { name: 'Empréstimo', color: '#000000' } });
    await loan();
    await ensureSystemCategories();
    await ensureSystemCategories();
    const entries = await prisma.entry.findMany();
    expect(new Set(entries.map((entry) => entry.categoryId))).toEqual(new Set([own.id]));
    expect(await prisma.category.count()).toBe(4);
  });
});
