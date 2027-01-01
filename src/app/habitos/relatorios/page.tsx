'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { DONE_COLOR } from '@/components/habits/labels';
import { ProgressBar } from '@/components/projects/progress-bar';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { addDays, dayRange, WEEKDAY_SHORT, weekStart } from '@/domain/habits/days';
import { consistency, dayScore, streakLabel, streaks, weekdayRates } from '@/domain/habits/progress';
import { useHabits } from '@/hooks/habits';
import { formatDateBR, todayISO } from '@/lib/dates';
import type { HabitDTO } from '@/types/habits';

const percentText = (value: number | null) => (value === null ? '—' : `${value}%`);

function Comparison({ title, now, before, against }: ComparisonProps) {
  const delta = now !== null && before !== null ? now - before : null;
  return (
    <GlassCard className="p-4">
      <p className="text-sm text-gray-400">{title}</p>
      <p className="text-3xl font-bold tabular-nums text-white">{percentText(now)}</p>
      <p className="flex items-center gap-1 text-xs text-gray-400">
        {delta === null || delta === 0 ? null : delta > 0 ? (
          <ArrowUp size={12} className="text-ok" />
        ) : (
          <ArrowDown size={12} className="text-danger" />
        )}
        {delta === null
          ? `Sem dados ${against}`
          : delta === 0
            ? `Igual ${against}`
            : `${Math.abs(delta)} pontos ${delta > 0 ? 'acima' : 'abaixo'} ${against}`}
      </p>
    </GlassCard>
  );
}

interface ComparisonProps {
  title: string;
  now: number | null;
  before: number | null;
  against: string;
}

function Heatmap({ habits, today }: { habits: HabitDTO[]; today: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const days = dayRange(weekStart(addDays(today, -364)), today);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);

  return (
    <div ref={scroller} className="overflow-x-auto pb-2">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
        {days.map((day) => {
          const score = dayScore(habits, day, today);
          const label = `${formatDateBR(day)}: ${score === null ? 'sem registro' : `${score}% feito`}`;
          return (
            <span
              key={day}
              title={label}
              className="h-3 w-3 rounded-sm bg-white/5"
              style={
                score ? { backgroundColor: DONE_COLOR, opacity: 0.25 + (score / 100) * 0.75 } : undefined
              }
            />
          );
        })}
      </div>
    </div>
  );
}

export default function HabitosRelatoriosPage() {
  const today = todayISO();
  const { data: habits, error } = useHabits();
  const back = (days: number) => addDays(today, -days);

  if (error) return <p className="text-sm text-danger">{error.message}</p>;
  if (!habits) return <GlassCard className="h-40 animate-pulse" />;

  const monday = weekStart(today);
  const rates = weekdayRates(habits, back(89), today);
  const known = rates.filter((rate) => rate.percent !== null);
  const best = [...known].sort((a, b) => b.percent! - a.percent!)[0];
  const worst = [...known].sort((a, b) => a.percent! - b.percent!)[0];
  const rows = habits.map((habit) => {
    const now = consistency([habit], back(29), today, today);
    const before = consistency([habit], back(59), back(30), today);
    return {
      habit,
      now,
      falling: now !== null && before !== null && before - now >= 10,
      ...streaks(habit, today),
    };
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Hábitos" subtitle="Relatórios" />

      {habits.length === 0 ? (
        <GlassCard className="p-12 text-center text-gray-400">
          Os relatórios aparecem depois que você criar um hábito.
        </GlassCard>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Comparison
              title="Constância nesta semana"
              now={consistency(habits, monday, today, today)}
              before={consistency(habits, addDays(monday, -7), addDays(monday, -1), today)}
              against="da semana passada"
            />
            <Comparison
              title="Constância nos últimos 30 dias"
              now={consistency(habits, back(29), today, today)}
              before={consistency(habits, back(59), back(30), today)}
              against="dos 30 dias antes"
            />
          </div>

          <GlassCard className="p-4">
            <CardHeader title="Último ano" subtitle="Quanto mais forte o verde, mais hábitos feitos no dia" />
            <Heatmap habits={habits} today={today} />
          </GlassCard>

          <div className="grid gap-4 lg:grid-cols-2">
            <GlassCard className="p-4">
              <CardHeader
                title="Por dia da semana"
                subtitle={
                  best && worst && best.percent !== worst.percent
                    ? `Melhor: ${WEEKDAY_SHORT[best.weekday]} · Pior: ${WEEKDAY_SHORT[worst.weekday]}`
                    : 'Últimos 90 dias'
                }
              />
              <ul className="space-y-2">
                {rates.map((rate) => (
                  <li
                    key={rate.weekday}
                    className="grid grid-cols-[3rem_1fr_3rem] items-center gap-3 text-sm"
                  >
                    <span className="text-gray-400">{WEEKDAY_SHORT[rate.weekday]}</span>
                    <ProgressBar value={(rate.percent ?? 0) / 100} color="#3B82F6" />
                    <span className="text-right tabular-nums text-gray-100">{percentText(rate.percent)}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>

            <GlassCard className="p-4">
              <CardHeader title="Por hábito" subtitle="Constância nos últimos 30 dias" />
              <ul className="divide-y divide-white/5">
                {rows.map(({ habit, now, falling, current, best: record, unit }) => (
                  <li key={habit.id} className="py-3">
                    <div className="mb-2 flex justify-between gap-3">
                      <span className="min-w-0 break-words font-medium text-gray-100">{habit.name}</span>
                      <span className="tabular-nums text-white">{percentText(now)}</span>
                    </div>
                    <ProgressBar value={(now ?? 0) / 100} color={habit.color} />
                    <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-gray-400">
                      <span>Atual: {streakLabel(current, unit)}</span>
                      <span>Recorde: {streakLabel(record, unit)}</span>
                      {falling && <span className="font-medium text-amber-300">Em queda</span>}
                    </p>
                  </li>
                ))}
              </ul>
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}
