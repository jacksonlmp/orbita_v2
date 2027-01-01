'use client';

import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { MonthView } from '@/components/habits/month-view';
import { WeekView } from '@/components/habits/week-view';
import { Button, IconButton } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { addDays, weekDays } from '@/domain/habits/days';
import { useHabitLog, useHabits } from '@/hooks/habits';
import { addMonths, formatDayMonth, monthLong, todayISO } from '@/lib/dates';
import type { HabitDTO } from '@/types/habits';

const VIEWS = { week: 'Semana', month: 'Mês' } as const;

type View = keyof typeof VIEWS;

export default function HistoricoPage() {
  const today = todayISO();
  const { data: habits, error } = useHabits();
  const log = useHabitLog();
  const [view, setView] = useState<View>('month');
  const [anchor, setAnchor] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));

  const weekly = view === 'week';
  const days = weekDays(anchor);
  const current = weekly ? days.includes(today) : month === today.slice(0, 7);
  const atEnd = weekly ? days[6] >= today : month >= today.slice(0, 7);
  const move = (amount: number) =>
    weekly ? setAnchor(addDays(anchor, amount * 7)) : setMonth(addMonths(month, amount));
  const toggle = (habit: HabitDTO, day: string, done: boolean) => log.mutate({ id: habit.id, day, done });

  return (
    <div
      className={clsx('flex flex-col gap-4', weekly ? 'mx-auto max-w-4xl' : 'md:min-h-[calc(100dvh-2rem)]')}
    >
      <PageHeader
        title="Hábitos"
        subtitle="Histórico"
        action={
          <div className="flex gap-1">
            {(Object.keys(VIEWS) as View[]).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => setView(option)}
                className={clsx(
                  'h-11 rounded-lg border px-4 text-sm font-medium transition',
                  view === option
                    ? 'border-accent/60 bg-accent/15 text-white'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:text-gray-100',
                )}
              >
                {VIEWS[option]}
              </button>
            ))}
          </div>
        }
      />
      {error && <p className="text-sm text-danger">{error.message}</p>}

      <GlassCard className="flex flex-1 flex-col p-4">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <IconButton aria-label={weekly ? 'Semana anterior' : 'Mês anterior'} onClick={() => move(-1)}>
            <ChevronLeft size={16} />
          </IconButton>
          <p className="min-w-40 text-center font-semibold tabular-nums text-white">
            {weekly ? `${formatDayMonth(days[0])} a ${formatDayMonth(days[6])}` : monthLong(month)}
          </p>
          <IconButton
            aria-label={weekly ? 'Próxima semana' : 'Próximo mês'}
            disabled={atEnd}
            onClick={() => move(1)}
          >
            <ChevronRight size={16} />
          </IconButton>
          {!current && (
            <Button
              onClick={() => {
                setAnchor(today);
                setMonth(today.slice(0, 7));
              }}
            >
              Hoje
            </Button>
          )}
        </div>

        {habits?.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-400">Crie um hábito na tela Hoje.</p>
        )}
        {habits && habits.length > 0 && weekly && (
          <WeekView habits={habits} anchor={anchor} today={today} onToggle={toggle} />
        )}
        {habits && habits.length > 0 && !weekly && (
          <MonthView habits={habits} month={month} today={today} onToggle={toggle} />
        )}
      </GlassCard>
    </div>
  );
}
