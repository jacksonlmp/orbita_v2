import { dateFor } from '@/lib/dates';

export interface RecurrenceLike {
  startMonth: string;
  endMonth: string | null;
  active: boolean;
  dayOfMonth: number;
}

export function isRecurrenceActiveIn(recurrence: RecurrenceLike, monthKey: string): boolean {
  if (!recurrence.active) return false;
  if (monthKey < recurrence.startMonth) return false;
  if (recurrence.endMonth && monthKey > recurrence.endMonth) return false;
  return true;
}

export function recurrenceDueDate(recurrence: RecurrenceLike, monthKey: string): Date {
  return dateFor(monthKey, recurrence.dayOfMonth);
}
