import { addMonths, dateFor, monthKeyOf, parseISODate } from '@/lib/dates';

export function splitInstallments(totalCents: number, count: number): number[] {
  const base = Math.floor(totalCents / count);
  const remainder = totalCents - base * count;
  return Array.from({ length: count }, (_, index) => (index === 0 ? base + remainder : base));
}

export interface InstallmentPlanInput {
  totalCents: number;
  count: number;
  firstDueDate: string;
  paidInstallments?: number;
}

export interface InstallmentPlanItem {
  number: number;
  amountCents: number;
  monthKey: string;
  dueDate: Date;
}

export function buildInstallmentPlan({
  totalCents,
  count,
  firstDueDate,
  paidInstallments = 0,
}: InstallmentPlanInput): InstallmentPlanItem[] {
  const first = parseISODate(firstDueDate);
  const firstMonth = addMonths(monthKeyOf(first), -paidInstallments);
  const day = first.getUTCDate();
  return splitInstallments(totalCents, count).map((amountCents, index) => {
    const monthKey = addMonths(firstMonth, index);
    return { number: index + 1, amountCents, monthKey, dueDate: dateFor(monthKey, day) };
  });
}
