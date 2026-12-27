import { addMonths, dateFor, monthKeyOf, toISODate } from '@/lib/dates';

export function splitCents(totalCents: number, count: number): number[] {
  const base = Math.floor(totalCents / count);
  const remainder = totalCents - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

export function monthlyDates(firstDate: string, count: number): string[] {
  const day = Number(firstDate.slice(8, 10));
  return Array.from({ length: count }, (_, index) =>
    toISODate(dateFor(addMonths(monthKeyOf(firstDate), index), day)),
  );
}
