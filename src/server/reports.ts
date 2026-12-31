import { prisma } from '@/lib/db';
import { addMonths, monthRange, todayISO } from '@/lib/dates';
import { buildInsights, type ReportData } from '@/domain/finance/insights';
import { monthTotals, percentChange } from '@/domain/finance/summary';
import type { ReportCategoryDTO, ReportDTO } from '@/types/finance';
import { ensureRecurringForRange, toEntryDTO } from './finance';
import { ensureSystemCategories } from './system-categories';

const TREND_MONTHS = 6;
const TOP_EXPENSES = 5;

const sum = (entries: { amountCents: number }[]) =>
  entries.reduce((total, entry) => total + entry.amountCents, 0);

export async function getReport(month: string): Promise<ReportDTO> {
  const from = addMonths(month, 1 - TREND_MONTHS);
  await ensureRecurringForRange(from, month);
  await ensureSystemCategories();
  const entries = await prisma.entry.findMany({
    where: { monthKey: { gte: from, lte: month } },
    include: { category: true, loan: { select: { kind: true } } },
    orderBy: [{ amountCents: 'desc' }, { dueDate: 'asc' }],
  });

  const today = todayISO();
  const regular = entries.filter((entry) => !entry.reserveId);
  const expenses = regular.filter((entry) => entry.type === 'EXPENSE');
  const current = expenses.filter((entry) => entry.monthKey === month);
  const previous = expenses.filter((entry) => entry.monthKey === addMonths(month, -1));
  const totals = monthTotals(
    regular.filter((entry) => entry.monthKey === month),
    today,
  );

  const categories = new Map<string | null, ReportCategoryDTO>();
  for (const entry of current) {
    const key = entry.category?.id ?? null;
    const item = categories.get(key) ?? {
      id: key,
      name: entry.category?.name ?? 'Sem categoria',
      color: entry.category?.color ?? '#6B7280',
      amountCents: 0,
      previousCents: sum(previous.filter((other) => other.categoryId === key)),
    };
    item.amountCents += entry.amountCents;
    categories.set(key, item);
  }

  const saved = entries
    .filter((entry) => entry.reserveId && entry.monthKey === month)
    .reduce((total, entry) => total + (entry.type === 'EXPENSE' ? 1 : -1) * entry.amountCents, 0);

  const data: ReportData = {
    month,
    incomeCents: totals.incomeCents,
    spentCents: totals.expenseCents,
    previousSpentCents: sum(previous),
    changePct: percentChange(totals.expenseCents, sum(previous)),
    paidCents: totals.paidExpenseCents,
    pendingCents: totals.pendingExpenseCents,
    overdueCount: totals.overdueCount,
    installmentCents: sum(
      current.filter((entry) => entry.installmentTotal !== null || entry.loanId || entry.insuranceId),
    ),
    recurringCents: sum(current.filter((entry) => entry.recurringId)),
    savedCents: saved,
    categories: [...categories.values()].sort((a, b) => b.amountCents - a.amountCents),
    topExpenses: current.slice(0, TOP_EXPENSES).map((entry) => toEntryDTO(entry, today)),
    trend: monthRange(from, month).map((key) => ({
      month: key,
      spentCents: sum(expenses.filter((entry) => entry.monthKey === key)),
    })),
    partialInvoices: current.flatMap((entry) =>
      entry.cardId && entry.paid && (entry.originalAmountCents ?? 0) > entry.amountCents
        ? [
            {
              id: entry.id,
              name: entry.description,
              invoiceCents: entry.originalAmountCents!,
              paidCents: entry.amountCents,
            },
          ]
        : [],
    ),
  };

  return { ...data, insights: buildInsights(data) };
}
