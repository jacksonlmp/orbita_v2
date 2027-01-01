import { parseISODate, toISODate } from '@/lib/dates';

export function addDays(day: string, amount: number): string {
  const date = parseISODate(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return toISODate(date);
}

export const weekdayOf = (day: string) => parseISODate(day).getUTCDay();

export const weekStart = (day: string) => addDays(day, -((weekdayOf(day) + 6) % 7));

export const weekDays = (day: string) => {
  const start = weekStart(day);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
};

export function dayRange(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
