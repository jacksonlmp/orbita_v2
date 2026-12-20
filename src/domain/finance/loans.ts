import { addMonths, dateFor, monthKeyOf, parseISODate } from '@/lib/dates';

export interface LoanScheduleItem {
  number: number;
  monthKey: string;
  dueDate: Date;
}

export function buildLoanSchedule(nextDueDate: string, count: number, paidCount = 0): LoanScheduleItem[] {
  const next = parseISODate(nextDueDate);
  const firstMonth = addMonths(monthKeyOf(next), -paidCount);
  const day = next.getUTCDate();
  return Array.from({ length: count }, (_, index) => {
    const monthKey = addMonths(firstMonth, index);
    return { number: index + 1, monthKey, dueDate: dateFor(monthKey, day) };
  });
}
