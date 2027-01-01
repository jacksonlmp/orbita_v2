'use client';

import clsx from 'clsx';
import { Check, Minus } from 'lucide-react';
import { WEEKDAY_SHORT, weekDays, weekdayOf } from '@/domain/habits/days';
import { isDone, isScheduled, stateOn, type DayState } from '@/domain/habits/progress';
import { formatDayMonth } from '@/lib/dates';
import type { HabitDTO } from '@/types/habits';
import { DONE_COLOR } from './labels';

const STATE_LABELS: Record<DayState, string> = {
  done: 'feito',
  missed: 'não feito',
  pending: 'em aberto',
  off: 'sem registro',
};

const COLUMNS = 'grid grid-cols-7 gap-1 sm:grid-cols-[minmax(0,1fr)_repeat(7,3rem)]';

interface Props {
  habits: HabitDTO[];
  anchor: string;
  today: string;
  onToggle: (habit: HabitDTO, day: string, done: boolean) => void;
}

function Cell({
  habit,
  day,
  today,
  onToggle,
}: Omit<Props, 'habits' | 'anchor'> & { habit: HabitDTO; day: string }) {
  const state = stateOn(habit, day, today);
  const locked = day > today || !isScheduled(habit, day);
  const unplanned = day <= today && locked;
  const label = `${habit.name}, ${formatDayMonth(day)}: ${unplanned ? 'não programado' : STATE_LABELS[state]}`;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={locked}
      onClick={() => onToggle(habit, day, !isDone(habit, day))}
      className={clsx(
        'flex h-10 items-center justify-center rounded-md border transition',
        state === 'done' && 'border-transparent text-black/70',
        state === 'missed' && 'border-danger/30 bg-danger/10 text-red-300',
        (state === 'pending' || state === 'off') && 'border-white/10 text-gray-400',
        locked && 'opacity-30',
        unplanned && 'border-dashed',
        !locked && 'hover:border-white/40',
      )}
      style={state === 'done' ? { backgroundColor: DONE_COLOR } : undefined}
    >
      {state === 'done' && <Check size={16} strokeWidth={3} />}
      {state === 'missed' && <Minus size={16} />}
    </button>
  );
}

export function WeekView({ habits, anchor, today, onToggle }: Props) {
  const days = weekDays(anchor);
  return (
    <>
      <div className={clsx(COLUMNS, 'mb-2')}>
        <span className="hidden sm:block" />
        {days.map((day) => (
          <span
            key={day}
            className={clsx('text-center text-xs', day === today ? 'font-bold text-white' : 'text-gray-400')}
          >
            {WEEKDAY_SHORT[weekdayOf(day)]}
            <br />
            {day.slice(8)}
          </span>
        ))}
      </div>
      <ul className="divide-y divide-white/5">
        {habits.map((habit) => (
          <li key={habit.id} className={clsx(COLUMNS, 'items-center py-2')}>
            <p className="col-span-7 break-words text-sm font-medium text-gray-100 sm:col-span-1">
              {habit.name}
            </p>
            {days.map((day) => (
              <Cell key={day} habit={habit} day={day} today={today} onToggle={onToggle} />
            ))}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-gray-400">
        Toque em um dia para marcar ou desmarcar. Os tracejados são dias em que o hábito não estava
        programado.
      </p>
    </>
  );
}
