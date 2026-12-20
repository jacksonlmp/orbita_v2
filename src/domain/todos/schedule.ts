import { parseISODate, toISODate } from '@/lib/dates';

export const WEEKDAY_NAMES = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

export const WEEKDAY_INITIALS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WORK_DAYS = [1, 2, 3, 4, 5];
const WEEKEND_DAYS = [0, 6];

export function addDays(iso: string, amount: number): string {
  return toISODate(new Date(parseISODate(iso).getTime() + amount * 86_400_000));
}

export function weekdayOf(iso: string): number {
  return parseISODate(iso).getUTCDay();
}

export function eachDay(from: string, to: string): string[] {
  const days: string[] = [];
  for (let cursor = from; cursor <= to; cursor = addDays(cursor, 1)) days.push(cursor);
  return days;
}

export function parseRepeatDays(value: string | null | undefined): number[] {
  if (!value) return [];
  return [...new Set(value.split(',').map(Number))]
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6)
    .sort((a, b) => a - b);
}

export function serializeRepeatDays(days: number[]): string | null {
  const unique = [...new Set(days)].sort((a, b) => a - b);
  return unique.length > 0 ? unique.join(',') : null;
}

const sameDays = (left: number[], right: number[]) =>
  left.length === right.length && left.every((day, index) => day === right[index]);

export type RepeatPreset = 'NONE' | 'DAILY' | 'WEEKDAYS' | 'WEEKENDS' | 'SINGLE' | 'CUSTOM';

export function repeatPreset(days: number[]): RepeatPreset {
  if (days.length === 0) return 'NONE';
  if (sameDays(days, ALL_DAYS)) return 'DAILY';
  if (sameDays(days, WORK_DAYS)) return 'WEEKDAYS';
  if (sameDays(days, WEEKEND_DAYS)) return 'WEEKENDS';
  if (days.length === 1) return 'SINGLE';
  return 'CUSTOM';
}

export const presetDays = (preset: Exclude<RepeatPreset, 'SINGLE' | 'CUSTOM'>): number[] =>
  preset === 'DAILY'
    ? ALL_DAYS
    : preset === 'WEEKDAYS'
      ? WORK_DAYS
      : preset === 'WEEKENDS'
        ? WEEKEND_DAYS
        : [];

export function describeRepeat(days: number[]): string {
  const preset = repeatPreset(days);
  if (preset === 'NONE') return 'Não repete';
  if (preset === 'DAILY') return 'Todos os dias';
  if (preset === 'WEEKDAYS') return 'Dias úteis (seg a sex)';
  if (preset === 'WEEKENDS') return 'Finais de semana';
  const names = days.map((day) => WEEKDAY_NAMES[day].replace('-feira', ''));
  if (preset === 'SINGLE') {
    const single = WEEKDAY_NAMES[days[0]];
    return `${single === 'sábado' || single === 'domingo' ? 'Todo' : 'Toda'} ${single}`;
  }
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

export interface Schedulable {
  date: string;
  repeatDays: number[];
}

export function occursOn(task: Schedulable, day: string): boolean {
  if (task.repeatDays.length === 0) return task.date === day;
  return day >= task.date && task.repeatDays.includes(weekdayOf(day));
}

export function currentStreak(completedDays: Set<string>, today: string): number {
  let cursor = completedDays.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (completedDays.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}
