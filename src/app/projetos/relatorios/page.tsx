'use client';

import { AlertTriangle, CheckCircle2, FileText, FolderKanban } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { Segmented } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/page-header';
import { StatTile } from '@/components/ui/stat-tile';
import { ProgressBar } from '@/components/projects/progress-bar';
import { addDays } from '@/domain/todos/schedule';
import { useProjectReport } from '@/hooks/projects';
import { formatDayMonth, todayISO } from '@/lib/dates';

type Period = '30' | '90' | '180';

interface TooltipProps {
  active?: boolean;
  label?: string;
  payload?: { name: string; value: number }[];
}

function CountTooltip({ active, label, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#141824]/95 px-3 py-2 text-xs shadow-glass">
      <p className="mb-1 font-semibold text-gray-100">Semana de {label}</p>
      <p className="text-gray-300">
        <span className="font-medium text-white">{payload[0].value}</span> cartão(ões) concluído(s)
      </p>
    </div>
  );
}

export default function RelatoriosProjetosPage() {
  const today = todayISO();
  const [period, setPeriod] = useState<Period>('30');
  const from = addDays(today, -(Number(period) - 1));
  const { data } = useProjectReport(from, today);

  const rows = (data?.weeks ?? []).map((week) => ({
    label: formatDayMonth(week.weekStart),
    Concluídos: week.count,
  }));

  return (
    <div className="space-y-4">
      <PageHeader title="Projetos" subtitle="Relatórios" />

      <div className="flex justify-end">
        <Segmented
          value={period}
          onChange={setPeriod}
          options={[
            { value: '30', label: '30d' },
            { value: '90', label: '90d' },
            { value: '180', label: '180d' },
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={<FolderKanban size={22} />}
          label="Projetos ativos"
          value={String(data?.activeProjects ?? 0)}
        />
        <StatTile
          icon={<CheckCircle2 size={22} />}
          label="Cartões concluídos"
          value={String(data?.completedCards ?? 0)}
          hint={`Últimos ${period} dias`}
        />
        <StatTile
          icon={<AlertTriangle size={22} />}
          label="Cartões atrasados"
          value={String(data?.overdueCards ?? 0)}
          hint="Em projetos ativos"
        />
        <StatTile
          icon={<FileText size={22} />}
          label="Notas criadas"
          value={String(data?.notesCreated ?? 0)}
          hint={`Últimos ${period} dias`}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <GlassCard className="p-5 xl:col-span-2">
          <CardHeader title="Cartões concluídos por semana" subtitle={`Últimos ${period} dias`} />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="bar-cards" x1="0" y1="0" x2="0" y2="1">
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
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CountTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                <Bar
                  dataKey="Concluídos"
                  fill="url(#bar-cards)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={40}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <CardHeader title="Projetos parados" subtitle="Ativos sem atividade há 14 dias ou mais" />
          {data && data.stalled.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">Nenhum projeto parado. 🎉</p>
          ) : (
            <ul className="space-y-2">
              {data?.stalled.map((project) => (
                <li key={project.id}>
                  <Link
                    href={`/projetos/${project.id}`}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm text-gray-100">{project.name}</span>
                    <span className="text-xs text-amber-400">{project.daysIdle} dias</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>
      </div>

      <GlassCard className="p-5">
        <CardHeader title="Progresso por projeto" subtitle="Cartões concluídos ÷ total" />
        {data && data.projects.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">Nenhum projeto ainda.</p>
        ) : (
          <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2">
            {data?.projects.map((project) => (
              <li key={project.id}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <Link
                    href={`/projetos/${project.id}`}
                    className="flex min-w-0 items-center gap-2 text-gray-100 hover:text-white"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    <span className="truncate">{project.name}</span>
                  </Link>
                  <span className="shrink-0 text-xs text-gray-400">
                    {project.done}/{project.total} · {Math.round(project.progress * 100)}%
                  </span>
                </div>
                <ProgressBar value={project.progress} color={project.color} />
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </div>
  );
}
