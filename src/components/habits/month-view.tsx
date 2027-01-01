'use client';

import clsx from 'clsx';
import { Check, Minus } from 'lucide-react';
import { WEEKDAY_SHORT, weekdayOf } from '@/domain/habits/days';
import { isDone, isScheduled, stateOn } from '@/domain/habits/progress';
import { dateFor, daysInMonth, formatDayMonth, toISODate } from '@/lib/dates';
import type { HabitDTO } from '@/types/habits';
import { DONE_COLOR } from './labels';

interface Props {
  habits: HabitDTO[];
  month: string;
  today: string;
  onToggle: (habit: HabitDTO, day: string, done: boolean) => void;
}

function DayItem({
  habit,
  day,
  today,
  onToggle,
}: Omit<Props, 'habits' | 'month'> & { habit: HabitDTO; day: string }) {
  const state = stateOn(habit, day, today);
  const done = isDone(habit, day);
  const future = day > today;
  const status = future
    ? 'ainda não chegou'
    : done
      ? 'feito'
      : state === 'missed'
        ? 'não feito'
        : 'em aberto';
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`${habit.name}, ${formatDayMonth(day)}: ${status}`}
      title={habit.name}
      disabled={future}
      onClick={() => onToggle(habit, day, !done)}
      className={clsx(
        'flex min-h-6 w-full items-center gap-1 rounded px-1 text-left text-xs transition-colors md:min-h-5',
        done && 'font-medium text-black/80',
        !done && state === 'missed' && 'bg-danger/10 text-red-300',
        !done && state !== 'missed' && 'bg-white/5 text-gray-100',
        future ? 'opacity-40' : 'hover:ring-1 hover:ring-white/40',
      )}
      style={done ? { backgroundColor: DONE_COLOR } : undefined}
    >
      {done ? (
        <Check size={12} strokeWidth={3} className="shrink-0" aria-hidden />
      ) : state === 'missed' ? (
        <Minus size={12} className="shrink-0" aria-hidden />
      ) : (
        <span
          className="mx-0.5 h-2 w-2 shrink-0 rounded-full border"
          style={{ borderColor: habit.color }}
          aria-hidden
        />
      )}
      <span className="truncate">{habit.name}</span>
    </button>
  );
}

export function MonthView({ habits, month, today, onToggle }: Props) {
  const days = Array.from({ length: daysInMonth(month) }, (_, index) => toISODate(dateFor(month, index + 1)));
  const lead = (weekdayOf(days[0]) + 6) % 7;
  const itemsOf = (day: string) => habits.filter((habit) => isScheduled(habit, day));
  const countOf = (day: string) => {
    const items = itemsOf(day);
    return day > today || items.length === 0
      ? null
      : `${items.filter((habit) => isDone(habit, day)).length}/${items.length}`;
  };
  const list = (day: string) =>
    itemsOf(day).map((habit) => (
      <DayItem key={habit.id} habit={habit} day={day} today={today} onToggle={onToggle} />
    ));
  const recent = days.filter((day) => day <= today && itemsOf(day).length > 0).reverse();

  return (
    <>
      <div className="hidden flex-1 flex-col md:flex">
        <div className="mb-1 grid grid-cols-7 gap-1">
          {[1, 2, 3, 4, 5, 6, 0].map((weekday) => (
            <span key={weekday} className="text-center text-xs text-gray-400">
              {WEEKDAY_SHORT[weekday]}
            </span>
          ))}
        </div>
        <div className="grid flex-1 auto-rows-fr grid-cols-7 gap-1">
          {Array.from({ length: lead }, (_, index) => (
            <span key={index} />
          ))}
          {days.map((day) => (
            <div
              key={day}
              className={clsx(
                'flex min-h-24 min-w-0 flex-col gap-0.5 rounded-md border p-1',
                day === today ? 'border-white' : 'border-white/10',
              )}
            >
              <p className="flex justify-between px-1 text-xs tabular-nums text-gray-400">
                <span className={clsx(day === today && 'font-bold text-white')}>{Number(day.slice(8))}</span>
                <span>{countOf(day)}</span>
              </p>
              {list(day)}
            </div>
          ))}
        </div>
      </div>

      <ul className="divide-y divide-white/5 md:hidden">
        {recent.map((day) => (
          <li key={day} className="flex gap-3 py-3">
            <p className="w-10 shrink-0 text-center text-xs tabular-nums text-gray-400">
              {WEEKDAY_SHORT[weekdayOf(day)]}
              <span
                className={clsx('block text-lg font-bold', day === today ? 'text-white' : 'text-gray-300')}
              >
                {Number(day.slice(8))}
              </span>
              {countOf(day)}
            </p>
            <div className="grid min-w-0 flex-1 grid-cols-2 content-start gap-1">{list(day)}</div>
          </li>
        ))}
        {recent.length === 0 && (
          <li className="py-8 text-center text-sm text-gray-400">Nenhum hábito neste mês.</li>
        )}
      </ul>
    </>
  );
}
