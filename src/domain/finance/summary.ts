import { toISODate } from '@/lib/dates';
import type { EntryLike } from './types';

export interface MonthTotals {
  incomeCents: number;
  expenseCents: number;
  paidExpenseCents: number;
  pendingExpenseCents: number;
  pendingCount: number;
  overdueCount: number;
  resultCents: number;
}

export const isExpense = (entry: EntryLike) => entry.type === 'EXPENSE';

export const isIncome = (entry: EntryLike) => entry.type === 'INCOME';

export function isOverdue(entry: EntryLike, today: string): boolean {
  return isExpense(entry) && !entry.paid && toISODate(entry.dueDate) < today;
}

export function monthTotals(entries: EntryLike[], today: string): MonthTotals {
  const totals: MonthTotals = {
    incomeCents: 0,
    expenseCents: 0,
    paidExpenseCents: 0,
    pendingExpenseCents: 0,
    pendingCount: 0,
    overdueCount: 0,
    resultCents: 0,
  };
  for (const entry of entries) {
    if (isIncome(entry)) {
      totals.incomeCents += entry.amountCents;
      continue;
    }
    totals.expenseCents += entry.amountCents;
    if (entry.paid) {
      totals.paidExpenseCents += entry.amountCents;
    } else {
      totals.pendingExpenseCents += entry.amountCents;
      totals.pendingCount += 1;
      if (isOverdue(entry, today)) totals.overdueCount += 1;
    }
  }
  totals.resultCents = totals.incomeCents - totals.expenseCents;
  return totals;
}

export function consolidatedBalance(openingCents: number, entries: EntryLike[]): number {
  return entries.reduce((balance, entry) => {
    if (!entry.paid) return balance;
    return isIncome(entry) ? balance + entry.amountCents : balance - entry.amountCents;
  }, openingCents);
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}
