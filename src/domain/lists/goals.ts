import { parseISODate } from '@/lib/dates';
import type { ListDTO } from '@/types/lists';

export type Pace = 'done' | 'late' | 'behind' | 'onTrack' | null;

const TOLERANCE = 10;

const days = (from: string, to: string) =>
  (parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000;

export function paceOf(list: Pick<ListDTO, 'dueDate' | 'createdDay' | 'progress'>, today: string): Pace {
  if (list.progress.total > 0 && list.progress.percent === 100) return 'done';
  if (!list.dueDate || list.progress.total === 0) return null;
  if (list.dueDate < today) return 'late';
  const span = days(list.createdDay, list.dueDate);
  const expected = span <= 0 ? 0 : (days(list.createdDay, today) / span) * 100;
  return list.progress.percent + TOLERANCE < expected ? 'behind' : 'onTrack';
}
