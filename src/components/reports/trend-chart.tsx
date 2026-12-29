'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { monthLong, monthShort } from '@/lib/dates';
import { formatBRL, formatBRLRounded } from '@/lib/money';

interface TooltipProps {
  active?: boolean;
  payload?: { payload: { month: string; spentCents: number } }[];
}

function SpentTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const { month, spentCents } = payload[0].payload;
  return (
    <div className="rounded-xl border border-white/10 bg-[#141824]/95 px-3 py-2 text-xs shadow-glass">
      <p className="mb-1 font-semibold text-gray-100">{monthLong(month)}</p>
      <p className="font-medium text-white">{formatBRL(spentCents)}</p>
    </div>
  );
}

export function TrendChart({ trend }: { trend: { month: string; spentCents: number }[] }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={trend} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis
            dataKey="month"
            tickFormatter={monthShort}
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#9CA3AF', fontSize: 12 }}
          />
          <YAxis
            tickFormatter={formatBRLRounded}
            tickLine={false}
            axisLine={false}
            width={84}
            tick={{ fill: '#9CA3AF', fontSize: 12 }}
          />
          <Tooltip content={<SpentTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
          <Bar dataKey="spentCents" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
