'use client';

import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  PiggyBank,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { TrendChart } from '@/components/reports/trend-chart';
import { IconButton } from '@/components/ui/button';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { StatTile } from '@/components/ui/stat-tile';
import { useFinanceReport } from '@/hooks/reports';
import { addMonths, currentMonthKey, formatDateBR, monthLong } from '@/lib/dates';
import { formatBRL } from '@/lib/money';

const TONES = {
  good: { icon: CheckCircle2, color: 'text-ok' },
  warn: { icon: AlertTriangle, color: 'text-warn' },
  info: { icon: Info, color: 'text-accent' },
};

export default function RelatoriosFinanceiroPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const { data, error } = useFinanceReport(month);
  const money = (cents: number | undefined) => (cents === undefined ? '—' : formatBRL(cents));
  const change =
    data && data.changePct !== null
      ? `${data.changePct > 0 ? '+' : ''}${Math.round(data.changePct)}% sobre o mês anterior`
      : undefined;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Financeiro"
        subtitle="Relatórios"
        action={
          <div className="flex items-center gap-2">
            <IconButton aria-label="Mês anterior" onClick={() => setMonth(addMonths(month, -1))}>
              <ChevronLeft size={16} />
            </IconButton>
            <span className="min-w-44 text-center font-semibold text-white">{monthLong(month)}</span>
            <IconButton aria-label="Próximo mês" onClick={() => setMonth(addMonths(month, 1))}>
              <ChevronRight size={16} />
            </IconButton>
          </div>
        }
      />

      {error && <p className="text-sm text-danger">{error.message}</p>}

      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <StatTile icon={<Receipt size={20} />} label="Gastos" value={money(data?.spentCents)} hint={change} />
        <StatTile icon={<TrendingUp size={20} />} label="Receitas" value={money(data?.incomeCents)} />
        <StatTile
          icon={<Wallet size={20} />}
          label="Falta pagar"
          value={money(data?.pendingCents)}
          hint={data && `${formatBRL(data.paidCents)} já pagos`}
        />
        <StatTile icon={<PiggyBank size={20} />} label="Guardado" value={money(data?.savedCents)} />
      </div>

      {data && (
        <>
          <GlassCard className="p-4">
            <CardHeader title="Insights" subtitle={monthLong(data.month)} />
            {data.insights.length === 0 && (
              <p className="text-sm text-gray-400">Sem dados suficientes neste mês.</p>
            )}
            <ul className="grid gap-3 md:grid-cols-2">
              {data.insights.map((insight) => {
                const { icon: Icon, color } = TONES[insight.tone];
                return (
                  <li key={insight.id} className="flex gap-3 rounded-lg bg-white/5 p-4">
                    <Icon size={20} className={`mt-1 shrink-0 ${color}`} />
                    <div>
                      <p className="text-sm font-semibold text-white">{insight.title}</p>
                      <p className="text-sm text-gray-400">{insight.message}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </GlassCard>

          <div className="grid gap-4 xl:grid-cols-2">
            <GlassCard className="p-4">
              <CardHeader title="Gastos por categoria" />
              {data.categories.length === 0 && <p className="text-sm text-gray-400">Nenhum gasto no mês.</p>}
              <ul className="space-y-3">
                {data.categories.map((category) => (
                  <li key={category.id ?? 'none'}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="truncate text-gray-200">{category.name}</span>
                      <span className="shrink-0 tabular-nums text-white">
                        {formatBRL(category.amountCents)}
                        <span className="ml-2 text-gray-400">
                          {Math.round((category.amountCents / data.spentCents) * 100)}%
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/5">
                      <div
                        className="h-2 rounded-full"
                        style={{
                          width: `${(category.amountCents / data.spentCents) * 100}%`,
                          backgroundColor: category.color,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </GlassCard>

            <GlassCard className="p-4">
              <CardHeader title="Maiores gastos" />
              {data.topExpenses.length === 0 && <p className="text-sm text-gray-400">Nenhum gasto no mês.</p>}
              <ul className="divide-y divide-white/5">
                {data.topExpenses.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3 py-2 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-gray-200">{entry.description}</p>
                      <p className="text-xs text-gray-400">
                        {formatDateBR(entry.dueDate)} · {entry.category?.name ?? 'Sem categoria'}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-white">
                      {formatBRL(entry.amountCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          </div>

          <GlassCard className="p-4">
            <CardHeader title="Últimos 6 meses" subtitle="Total de gastos por mês" />
            <TrendChart trend={data.trend} />
          </GlassCard>
        </>
      )}
    </div>
  );
}
