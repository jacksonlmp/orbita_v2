export type MonthKey = string;

const pad = (n: number) => String(n).padStart(2, '0');

const formatKey = (year: number, month: number): MonthKey => `${year}-${pad(month)}`;

export const isMonthKey = (value: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

export const isISODate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseISODate(value);
  return !Number.isNaN(parsed.getTime()) && toISODate(parsed) === value;
};

export function parseMonthKey(key: MonthKey) {
  const [year, month] = key.split('-').map(Number);
  return { year, month };
}

const APP_TIME_ZONE = 'America/Sao_Paulo';

const zonedDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const zonedHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: APP_TIME_ZONE,
  hour: '2-digit',
  hourCycle: 'h23',
});

export function todayISO(now = new Date()): string {
  return zonedDay.format(now);
}

export function currentMonthKey(now = new Date()): MonthKey {
  return todayISO(now).slice(0, 7);
}

export function currentHour(now = new Date()): number {
  return Number(zonedHour.format(now));
}

export function addMonths(key: MonthKey, amount: number): MonthKey {
  const { year, month } = parseMonthKey(key);
  const index = year * 12 + (month - 1) + amount;
  return formatKey(Math.floor(index / 12), (index % 12) + 1);
}

export function monthRange(from: MonthKey, to: MonthKey): MonthKey[] {
  const result: MonthKey[] = [];
  let cursor = from;
  while (cursor <= to) {
    result.push(cursor);
    cursor = addMonths(cursor, 1);
  }
  return result;
}

export function daysInMonth(key: MonthKey): number {
  const { year, month } = parseMonthKey(key);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function dateFor(key: MonthKey, day: number): Date {
  const { year, month } = parseMonthKey(key);
  const safeDay = Math.min(Math.max(day, 1), daysInMonth(key));
  return new Date(Date.UTC(year, month - 1, safeDay, 12));
}

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

export function toISODate(date: Date | string): string {
  if (typeof date === 'string') return date.slice(0, 10);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function monthKeyOf(date: Date | string): MonthKey {
  return toISODate(date).slice(0, 7);
}

export function monthShort(key: MonthKey): string {
  const { year, month } = parseMonthKey(key);
  const label = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
  const clean = label.replace('.', '');
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function monthLong(key: MonthKey): string {
  const { year, month } = parseMonthKey(key);
  const label = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatDayMonth(value: string): string {
  const [, month, day] = value.split('-');
  return `${day}/${month}`;
}

export function formatDateBR(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}
