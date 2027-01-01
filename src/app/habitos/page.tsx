'use client';

import { Flame, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { HabitForm } from '@/components/habits/habit-form';
import { HabitRow } from '@/components/habits/habit-row';
import { DONE_COLOR, MOMENT_LABELS } from '@/components/habits/labels';
import { Celebration } from '@/components/lists/celebration';
import { ProgressBar } from '@/components/projects/progress-bar';
import { Button, IconButton } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { daySummary, isScheduled, isWeekly } from '@/domain/habits/progress';
import { useHabitLog, useHabits } from '@/hooks/habits';
import { formatDateBR, todayISO } from '@/lib/dates';
import { HABIT_MOMENTS, type HabitDTO } from '@/types/habits';

export default function HabitosPage() {
  const today = todayISO();
  const { data: habits, error } = useHabits();
  const log = useHabitLog();
  const [form, setForm] = useState<{ habit: HabitDTO | null } | null>(null);

  const scheduled = (habits ?? []).filter((habit) => isScheduled(habit, today));
  const others = (habits ?? []).filter((habit) => !isScheduled(habit, today));
  const groups = [
    ...HABIT_MOMENTS.map((moment) => ({
      title: MOMENT_LABELS[moment],
      items: scheduled.filter((habit) => habit.moment === moment && !isWeekly(habit)),
    })),
    { title: 'Nesta semana', items: scheduled.filter(isWeekly) },
  ].filter((group) => group.items.length > 0);
  const summary = daySummary(habits ?? [], today);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader
        title="Hábitos"
        subtitle={`Hoje · ${formatDateBR(today)}`}
        action={
          <Button variant="primary" onClick={() => setForm({ habit: null })}>
            <Plus size={16} /> Novo hábito
          </Button>
        }
      />

      {error && <p className="text-sm text-danger">{error.message}</p>}

      {habits?.length === 0 && (
        <GlassCard className="flex flex-col items-center gap-3 p-12 text-center">
          <Flame size={32} className="text-gray-400" />
          <p className="text-lg font-semibold text-white">Nenhum hábito ainda</p>
          <p className="max-w-sm text-gray-400">Comece com um ou dois, como beber água ou ler 30 minutos.</p>
        </GlassCard>
      )}

      {summary.total > 0 && (
        <GlassCard className="p-4">
          <p className="mb-2 text-2xl font-bold tabular-nums text-white">
            {summary.done} de {summary.total}
            <span className="ml-2 text-sm font-normal text-gray-400">feitos hoje</span>
          </p>
          <ProgressBar
            value={summary.percent / 100}
            color={summary.percent === 100 ? DONE_COLOR : '#3B82F6'}
          />
        </GlassCard>
      )}

      {groups.map((group) => (
        <GlassCard key={group.title} className="px-4 pt-4">
          <h2 className="text-sm font-semibold text-gray-300">{group.title}</h2>
          <ul className="divide-y divide-white/5">
            {group.items.map((habit) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                day={today}
                today={today}
                onToggle={(done) => log.mutate({ id: habit.id, day: today, done })}
                onEdit={() => setForm({ habit })}
              />
            ))}
          </ul>
        </GlassCard>
      ))}

      {others.length > 0 && (
        <section className="px-4">
          <h2 className="text-sm font-semibold text-gray-400">Não é para hoje</h2>
          <ul>
            {others.map((habit) => (
              <li key={habit.id} className="flex items-center justify-between gap-3 py-1 text-gray-400">
                <span className="min-w-0 truncate">{habit.name}</span>
                <IconButton aria-label={`Editar ${habit.name}`} onClick={() => setForm({ habit })}>
                  <Pencil size={16} />
                </IconButton>
              </li>
            ))}
          </ul>
        </section>
      )}

      {habits && <Celebration percent={summary.percent} message="Todos os hábitos de hoje feitos!" />}
      {form && <HabitForm habit={form.habit} onClose={() => setForm(null)} />}
    </div>
  );
}
