import { currentHour, parseISODate, todayISO } from '@/lib/dates';

export type DeadlineTone = 'ok' | 'warn' | 'danger';

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export function describeDeadline(dueDate: string, now = new Date()): { label: string; tone: DeadlineTone } {
  const days = Math.round(
    (parseISODate(dueDate).getTime() - parseISODate(todayISO(now)).getTime()) / 86_400_000,
  );
  if (days < 0) return { label: `Expirou há ${plural(-days, 'dia', 'dias')}`, tone: 'danger' };
  if (days === 0)
    return { label: `Expira em ${plural(24 - currentHour(now), 'hora', 'horas')}`, tone: 'danger' };
  return { label: `Expira em ${plural(days, 'dia', 'dias')}`, tone: days <= 3 ? 'warn' : 'ok' };
}
