'use client';

import { CheckCircle2, Flame, Medal, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { Segmented } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/page-header';
import { StatTile } from '@/components/ui/stat-tile';
import { longDay, shortDate } from '@/components/todos/day-label';
import { TagChip } from '@/components/todos/tag-chip';
import { addDays } from '@/domain/todos/schedule';
import { useReport } from '@/hooks/todos';
import { formatDayMonth, todayISO } from '@/lib/dates';

type Period = '7' | '30' | '90';

interface TooltipProps {
  active?: boolean;
  label?: string;
  payload?: { name: string; value: number; color?: string }[];
}

function CountTooltip({ active, label, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#141824]/95 px-3 py-2 text-xs shadow-glass">
      <p className="mb-1 font-semibold text-gray-100">{label ?? payload[0].name}</p>
      <p className="text-gray-300">
        <span className="font-medium text-white">{payload[0].value}</span> concluída(s)
      </p>
    </div>
  );
}

export default function RelatoriosPage() {
  const today = todayISO();
  const [period, setPeriod] = useState<Period>('7');
  const from = addDays(today, -(Number(period) - 1));
  const { data } = useReport(from, today);

  const rows = (data?.days ?? []).map((item) => ({
    label: formatDayMonth(item.day),
    Concluídas: item.count,
  }));
  const hasData = (data?.total ?? 0) > 0;

  return (
    <div className="space-y-4">
      <PageHeader title="TO DO" subtitle="Relatórios" />

      <div className="flex justify-end">
        <Segmented
          value={period}
          onChange={setPeriod}
          options={[
            { value: '7', label: '7d' },
            { value: '30', label: '30d' },
            { value: '90', label: '90d' },
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={<CheckCircle2 size={22} />}
          label="Concluídas no período"
          value={String(data?.total ?? 0)}
        />
        <StatTile
          icon={<TrendingUp size={22} />}
          label="Média por dia"
          value={(data?.averagePerDay ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
        />
        <StatTile
          icon={<Medal size={22} />}
          label="Melhor dia"
          value={data?.bestDay ? `${data.bestDay.count} tarefas` : '—'}
          hint={data?.bestDay ? shortDate(data.bestDay.day) : undefined}
        />
        <StatTile
          icon={<Flame size={22} />}
          label="Sequência atual"
          value={`${data?.streak ?? 0} ${data?.streak === 1 ? 'dia' : 'dias'}`}
          hint="Dias seguidos com tarefas concluídas"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <GlassCard className="p-5 xl:col-span-2">
          <CardHeader title="Tarefas concluídas por dia" subtitle={`Últimos ${period} dias`} />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="bar-done" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#3B82F6" />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CountTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                <Bar
                  dataKey="Concluídas"
                  fill="url(#bar-done)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <CardHeader title="Por etiqueta" subtitle="Tarefas concluídas" />
          {hasData ? (
            <>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.byTag}
                      dataKey="count"
                      nameKey="name"
                      innerRadius={46}
                      outerRadius={72}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {data?.byTag.map((tag) => (
                        <Cell key={tag.name} fill={tag.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CountTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-2">
                {data?.byTag.map((tag) => (
                  <li key={tag.name} className="flex items-center justify-between text-sm">
                    <TagChip tag={tag} />
                    <span className="font-semibold tabular-nums text-white">{tag.count}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="py-16 text-center text-sm text-gray-500">Sem tarefas concluídas no período.</p>
          )}
        </GlassCard>
      </div>

      <GlassCard className="p-5">
        <CardHeader title="Histórico" subtitle="O que foi feito em cada dia" />
        {hasData ? (
          <div className="space-y-5">
            {data?.history.map((group) => (
              <div key={group.day}>
                <p className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5 text-sm font-semibold text-gray-200">
                  <span>{longDay(group.day)}</span>
                  <span className="font-normal text-gray-500">{group.items.length} concluída(s)</span>
                </p>
                <ul className="space-y-1.5">
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-300"
                    >
                      <CheckCircle2 size={15} className="text-green-400" />
                      <span className="text-gray-100">{item.title}</span>
                      {item.tags.map((tag) => (
                        <TagChip key={tag.id} tag={tag} />
                      ))}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-gray-500">Nenhuma tarefa concluída neste período.</p>
        )}
      </GlassCard>
    </div>
  );
}
