import { randomUUID } from 'node:crypto';
import { Prisma, type Category, type Entry, type Recurring } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest } from '@/lib/http';
import {
  addMonths,
  currentMonthKey,
  dateFor,
  monthKeyOf,
  monthRange,
  parseISODate,
  todayISO,
  toISODate,
} from '@/lib/dates';
import { isRecurrenceActiveIn, recurrenceDueDate } from '@/domain/finance/recurrence';
import { buildInstallmentPlan } from '@/domain/finance/installments';
import { consolidatedBalance, isOverdue, monthTotals, percentChange } from '@/domain/finance/summary';
import type {
  CategoryDTO,
  EntryDTO,
  EntryType,
  FlowPointDTO,
  RecurringDTO,
  SummaryDTO,
} from '@/types/finance';
import { currentUserId } from './context';
import { ensureSystemCategories } from './system-categories';

type EntryWithCategory = Entry & { category: Category | null; loan?: { kind: string } | null };
type RecurringWithCategory = Recurring & { category: Category | null };

const OPENING_BALANCE_KEY = 'openingBalanceCents';

export const toCategoryDTO = (category: Category | null): CategoryDTO | null =>
  category
    ? { id: category.id, name: category.name, color: category.color, system: category.systemKey !== null }
    : null;

export function toEntryDTO(entry: EntryWithCategory, today = todayISO()): EntryDTO {
  return {
    id: entry.id,
    type: entry.type as EntryType,
    description: entry.description,
    amountCents: entry.amountCents,
    originalAmountCents: entry.originalAmountCents,
    dueDate: toISODate(entry.dueDate),
    monthKey: entry.monthKey,
    paid: entry.paid,
    paidAt: entry.paidAt ? entry.paidAt.toISOString() : null,
    category: toCategoryDTO(entry.category),
    recurringId: entry.recurringId,
    cardId: entry.cardId,
    loanId: entry.loanId,
    loanKind: entry.loan ? (entry.loan.kind as 'LOAN' | 'FINANCING') : null,
    vehicleTaxId: entry.vehicleTaxId,
    insuranceId: entry.insuranceId,
    reserveId: entry.reserveId,
    installmentGroupId: entry.installmentGroupId,
    installmentNumber: entry.installmentNumber,
    installmentTotal: entry.installmentTotal,
    overdue: isOverdue(entry, today),
  };
}

export const toRecurringDTO = (recurring: RecurringWithCategory): RecurringDTO => ({
  id: recurring.id,
  type: recurring.type as EntryType,
  description: recurring.description,
  amountCents: recurring.amountCents,
  dayOfMonth: recurring.dayOfMonth,
  startMonth: recurring.startMonth,
  endMonth: recurring.endMonth,
  active: recurring.active,
  category: toCategoryDTO(recurring.category),
});

export async function ensureRecurringForRange(from: string, to: string): Promise<void> {
  const candidates = await prisma.recurring.findMany({
    where: {
      active: true,
      startMonth: { lte: to },
      OR: [{ endMonth: null }, { endMonth: { gte: from } }],
    },
  });
  if (candidates.length === 0) return;

  const months = monthRange(from, to);
  const existing = await prisma.entry.findMany({
    where: { monthKey: { in: months }, recurringId: { in: candidates.map((recurrence) => recurrence.id) } },
    select: { recurringId: true, monthKey: true },
  });
  const present = new Set(existing.map((entry) => `${entry.recurringId}:${entry.monthKey}`));

  for (const monthKey of months) {
    for (const recurrence of candidates) {
      if (present.has(`${recurrence.id}:${monthKey}`) || !isRecurrenceActiveIn(recurrence, monthKey))
        continue;
      try {
        await prisma.entry.create({
          data: {
            type: recurrence.type,
            description: recurrence.description,
            amountCents: recurrence.amountCents,
            dueDate: recurrenceDueDate(recurrence, monthKey),
            monthKey,
            categoryId: recurrence.categoryId,
            recurringId: recurrence.id,
          },
        });
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) throw error;
      }
    }
  }
}

export const ensureRecurringForMonth = (monthKey: string): Promise<void> =>
  ensureRecurringForRange(monthKey, monthKey);

export async function listEntries(monthKey: string): Promise<EntryDTO[]> {
  await ensureRecurringForMonth(monthKey);
  await ensureSystemCategories();
  const entries = await prisma.entry.findMany({
    where: { monthKey },
    include: { category: true, loan: { select: { kind: true } } },
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
  });
  const today = todayISO();
  return entries.map((entry) => toEntryDTO(entry, today));
}

export async function getOpeningBalance(): Promise<number> {
  const setting = await prisma.setting.findUnique({
    where: { userId_key: { userId: currentUserId(), key: OPENING_BALANCE_KEY } },
  });
  return setting ? Number(setting.value) || 0 : 0;
}

export async function setBalance(balanceCents: number): Promise<void> {
  await setOpeningBalance(balanceCents - (await paidBalance(0)));
}

export async function setOpeningBalance(cents: number): Promise<void> {
  await prisma.setting.upsert({
    where: { userId_key: { userId: currentUserId(), key: OPENING_BALANCE_KEY } },
    update: { value: String(cents) },
    create: { key: OPENING_BALANCE_KEY, value: String(cents) },
  });
}

async function paidBalance(openingCents: number, upToMonth?: string): Promise<number> {
  const grouped = await prisma.entry.groupBy({
    by: ['type'],
    where: { paid: true, ...(upToMonth ? { monthKey: { lte: upToMonth } } : {}) },
    _sum: { amountCents: true },
  });
  const entries = grouped.map((group) => ({
    type: group.type,
    amountCents: group._sum.amountCents ?? 0,
    paid: true,
    dueDate: '',
    monthKey: '',
  }));
  return consolidatedBalance(openingCents, entries);
}

export async function getSummary(monthKey: string): Promise<SummaryDTO> {
  await ensureRecurringForMonth(monthKey);
  const [entries, openingBalanceCents] = await Promise.all([
    prisma.entry.findMany({ where: { monthKey } }),
    getOpeningBalance(),
  ]);
  const totals = monthTotals(entries, todayISO());
  const [balanceCents, previousBalance] = await Promise.all([
    paidBalance(openingBalanceCents),
    paidBalance(openingBalanceCents, addMonths(currentMonthKey(), -1)),
  ]);
  return {
    month: monthKey,
    ...totals,
    balanceCents,
    balanceChangePct: percentChange(balanceCents, previousBalance),
    openingBalanceCents,
  };
}

export async function getFlow(from: string, to: string): Promise<FlowPointDTO[]> {
  await ensureRecurringForRange(from, to);
  const entries = await prisma.entry.findMany({
    where: { monthKey: { gte: from, lte: to } },
    select: { monthKey: true, type: true, amountCents: true, paid: true },
  });
  return monthRange(from, to).map((month) => {
    const monthEntries = entries.filter((entry) => entry.monthKey === month);
    const point: FlowPointDTO = {
      month,
      expenseCents: 0,
      incomeCents: 0,
      paidExpenseCents: 0,
      entryCount: monthEntries.length,
    };
    for (const entry of monthEntries) {
      if (entry.type === 'INCOME') {
        point.incomeCents += entry.amountCents;
      } else {
        point.expenseCents += entry.amountCents;
        if (entry.paid) point.paidExpenseCents += entry.amountCents;
      }
    }
    return point;
  });
}

export async function getUpcoming(limit: number): Promise<EntryDTO[]> {
  const current = currentMonthKey();
  await ensureRecurringForRange(current, addMonths(current, 1));
  await ensureSystemCategories();
  const entries = await prisma.entry.findMany({
    where: { type: 'EXPENSE', paid: false },
    include: { category: true, loan: { select: { kind: true } } },
    orderBy: { dueDate: 'asc' },
    take: limit,
  });
  const today = todayISO();
  return entries.map((entry) => toEntryDTO(entry, today));
}

export async function createInstallments(input: {
  description: string;
  totalCents: number;
  count: number;
  firstDueDate: string;
  categoryId?: string | null;
  paidInstallments?: number;
}): Promise<number> {
  const paidCount = input.paidInstallments ?? 0;
  const groupId = randomUUID();
  const plan = buildInstallmentPlan(input);
  await prisma.$transaction(
    plan.map((item) =>
      prisma.entry.create({
        data: {
          type: 'EXPENSE',
          description: input.description,
          amountCents: item.amountCents,
          dueDate: item.dueDate,
          monthKey: item.monthKey,
          categoryId: input.categoryId ?? null,
          installmentGroupId: groupId,
          installmentNumber: item.number,
          installmentTotal: input.count,
          paid: item.number <= paidCount,
          paidAt: item.number <= paidCount ? item.dueDate : null,
        },
      }),
    ),
  );
  return plan.length;
}

export async function updateEntry(
  id: string,
  data: {
    description?: string;
    amountCents?: number;
    dueDate?: string;
    categoryId?: string | null;
    paid?: boolean;
    paidAmountCents?: number;
  },
): Promise<Entry | null> {
  const current = await prisma.entry.findUnique({ where: { id } });
  if (!current) return null;
  const update: Prisma.EntryUncheckedUpdateInput = {};
  if (data.description !== undefined) update.description = data.description;
  if (data.amountCents !== undefined) update.amountCents = data.amountCents;
  if (data.categoryId !== undefined) update.categoryId = data.categoryId;
  if (data.dueDate !== undefined) {
    const monthKey = monthKeyOf(data.dueDate);
    if (current.recurringId && monthKey !== current.monthKey) {
      throw badRequest('Lançamentos recorrentes só podem mudar de dia dentro do mesmo mês');
    }
    update.dueDate = parseISODate(data.dueDate);
    update.monthKey = monthKey;
  }
  const amountEdited = data.amountCents !== undefined && data.amountCents !== current.amountCents;
  if (amountEdited) update.originalAmountCents = null;
  if (data.paid !== undefined) {
    update.paid = data.paid;
    update.paidAt = data.paid ? (current.paidAt ?? new Date()) : null;
  }
  if (data.paid === false && current.originalAmountCents !== null && !amountEdited) {
    update.amountCents = current.originalAmountCents;
    update.originalAmountCents = null;
  }
  if (data.paidAmountCents !== undefined) {
    if (!data.paid || (current.installmentTotal === null && current.cardId === null)) {
      throw badRequest('O valor pago só pode ser informado ao quitar uma parcela ou fatura');
    }
    const original = current.originalAmountCents ?? current.amountCents;
    update.amountCents = data.paidAmountCents;
    update.originalAmountCents = data.paidAmountCents === original ? null : original;
  }
  return prisma.entry.update({ where: { id }, data: update });
}

export async function deleteEntry(id: string, scope: 'one' | 'following' | 'all'): Promise<number> {
  const entry = await prisma.entry.findUnique({ where: { id } });
  if (!entry) return 0;
  if (!entry.installmentGroupId || scope === 'one') {
    await prisma.entry.delete({ where: { id } });
    return 1;
  }
  const where: Prisma.EntryWhereInput = { installmentGroupId: entry.installmentGroupId };
  if (scope === 'following') where.installmentNumber = { gte: entry.installmentNumber ?? 1 };
  const result = await prisma.entry.deleteMany({ where });
  return result.count;
}

export async function syncRecurringEntries(recurringId: string): Promise<void> {
  const recurrence = await prisma.recurring.findUnique({ where: { id: recurringId } });
  if (!recurrence) return;
  const from = currentMonthKey();
  const entries = await prisma.entry.findMany({
    where: { recurringId, paid: false, monthKey: { gte: from } },
  });
  for (const entry of entries) {
    if (!isRecurrenceActiveIn(recurrence, entry.monthKey)) {
      await prisma.entry.delete({ where: { id: entry.id } });
      continue;
    }
    await prisma.entry.update({
      where: { id: entry.id },
      data: {
        description: recurrence.description,
        amountCents: recurrence.amountCents,
        categoryId: recurrence.categoryId,
        dueDate: dateFor(entry.monthKey, recurrence.dayOfMonth),
      },
    });
  }
}

export async function endRecurring(id: string, fromMonth: string): Promise<boolean> {
  const recurrence = await prisma.recurring.findUnique({ where: { id } });
  if (!recurrence) return false;
  await prisma.entry.deleteMany({ where: { recurringId: id, paid: false, monthKey: { gte: fromMonth } } });
  if (fromMonth <= recurrence.startMonth) {
    await prisma.recurring.delete({ where: { id } });
  } else {
    await prisma.recurring.update({ where: { id }, data: { endMonth: addMonths(fromMonth, -1) } });
  }
  return true;
}
