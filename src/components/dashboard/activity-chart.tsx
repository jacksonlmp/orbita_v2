'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { monthShort } from '@/lib/dates';
import { formatBRL, formatBRLRounded } from '@/lib/money';
import type { FlowPointDTO } from '@/types/finance';

interface TooltipProps {
  active?: boolean;
  label?: string;
  payload?: { name: string; value: number; color: string }[];
}

function ChartTooltip({ active, label, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/10 bg-[#141824]/95 px-3 py-2 text-xs shadow-glass">
      <p className="mb-1 font-semibold text-gray-100">{label}</p>
      {payload.map((item) => (
        <p key={item.name} className="flex items-center justify-between gap-4 text-gray-300">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
            {item.name}
          </span>
          <span className="font-medium text-white">{formatBRL(item.value)}</span>
        </p>
      ))}
    </div>
  );
}

export function ActivityChart({ data, year }: { data: FlowPointDTO[]; year: number }) {
  const rows = data.map((point) => ({
    label: monthShort(point.month),
    Receitas: point.incomeCents,
    Gastos: point.expenseCents,
  }));

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="Receitas × Gastos"
        subtitle={`Evolução mensal em ${year}`}
        action={
          <div className="flex flex-col gap-1 text-xs text-gray-400 [@container(min-width:24rem)]:flex-row [@container(min-width:24rem)]:gap-4">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-accent" /> Receitas
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-accent-violet" /> Gastos
            </span>
          </div>
        }
      />
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="fill-income" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="fill-expense" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#6B7280', fontSize: 13 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#6B7280', fontSize: 13 }}
              axisLine={false}
              tickLine={false}
              width={84}
              tickFormatter={(value: number) => formatBRLRounded(value)}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
            <Area
              isAnimationActive={false}
              type="monotone"
              dataKey="Receitas"
              stroke="#3B82F6"
              strokeWidth={2.5}
              fill="url(#fill-income)"
            />
            <Area
              isAnimationActive={false}
              type="monotone"
              dataKey="Gastos"
              stroke="#8B5CF6"
              strokeWidth={2.5}
              strokeDasharray="6 4"
              fill="url(#fill-expense)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
