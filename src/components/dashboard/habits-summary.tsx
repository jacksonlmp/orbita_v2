'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { HabitRow } from '@/components/habits/habit-row';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { daySummary, isScheduled } from '@/domain/habits/progress';
import { useHabitLog } from '@/hooks/habits';
import { todayISO } from '@/lib/dates';
import type { HabitDTO } from '@/types/habits';

export function HabitsSummary({ habits }: { habits: HabitDTO[] | undefined }) {
  const today = todayISO();
  const log = useHabitLog();
  const scheduled = (habits ?? []).filter((habit) => isScheduled(habit, today));
  const { done, total } = daySummary(habits ?? [], today);

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="Hábitos de hoje"
        subtitle={total > 0 ? `${done} de ${total} feitos` : undefined}
        action={
          <Link href="/habitos" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white">
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      {habits && scheduled.length === 0 && (
        <p className="py-6 text-center text-sm text-gray-400">Nenhum hábito para hoje.</p>
      )}
      <ul className="divide-y divide-white/5">
        {scheduled.map((habit) => (
          <HabitRow
            key={habit.id}
            habit={habit}
            day={today}
            today={today}
            onToggle={(done) => log.mutate({ id: habit.id, day: today, done })}
          />
        ))}
      </ul>
    </GlassCard>
  );
}
