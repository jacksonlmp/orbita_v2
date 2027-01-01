'use client';

import clsx from 'clsx';
import { Check, Pencil } from 'lucide-react';
import { IconButton } from '@/components/ui/button';
import { doneInWeek, isDone, isWeekly, streakLabel, streaks } from '@/domain/habits/progress';
import type { HabitDTO } from '@/types/habits';
import { DONE_COLOR } from './labels';

export function HabitRow({
  habit,
  day,
  today,
  onToggle,
  onEdit,
}: {
  habit: HabitDTO;
  day: string;
  today: string;
  onToggle: (done: boolean) => void;
  onEdit?: () => void;
}) {
  const done = isDone(habit, day);
  const color = done ? DONE_COLOR : habit.color;
  const streak = streaks(habit, today);

  return (
    <li className="flex items-center gap-3 py-3">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={habit.name}
        onClick={() => onToggle(!done)}
        className="group flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition"
        style={{ borderColor: color, backgroundColor: done ? color : 'transparent' }}
      >
        <Check
          size={16}
          strokeWidth={3}
          className={done ? 'text-black/70' : 'text-transparent group-hover:text-white/70'}
        />
      </button>
      <div className="min-w-0 flex-1">
        <p className={clsx('break-words font-medium', done ? 'text-gray-400' : 'text-gray-100')}>
          {habit.name}
        </p>
        <p className="flex flex-wrap gap-x-3 text-xs text-gray-400">
          {isWeekly(habit) && (
            <span>
              {doneInWeek(habit, day)} de {habit.timesPerWeek} na semana
            </span>
          )}
          <span>
            {streak.current === 0
              ? 'Sem sequência'
              : `Sequência de ${streakLabel(streak.current, streak.unit)}`}
          </span>
        </p>
      </div>
      {onEdit && (
        <IconButton aria-label={`Editar ${habit.name}`} title="Editar" onClick={onEdit}>
          <Pencil size={16} />
        </IconButton>
      )}
    </li>
  );
}
