import { parseISODate } from '@/lib/dates';
import { addDays, WEEKDAY_NAMES, weekdayOf } from '@/domain/todos/schedule';

const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'UTC' })
    .format(parseISODate(iso))
    .replace('.', '');

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export const shortDate = (iso: string) => format(iso, { day: 'numeric', month: 'short' });

export function relativeLabel(iso: string, today: string): string {
  if (iso === today) return 'Hoje';
  if (iso === addDays(today, 1)) return 'Amanhã';
  if (iso === addDays(today, -1)) return 'Ontem';
  return capitalize(WEEKDAY_NAMES[weekdayOf(iso)]);
}

export function boardHeader(iso: string, today: string): string {
  return `${format(iso, { month: 'short' })} ${format(iso, { day: 'numeric' })} · ${relativeLabel(iso, today)}`;
}

export function longDay(iso: string): string {
  return capitalize(format(iso, { weekday: 'long', day: 'numeric', month: 'long' }));
}
