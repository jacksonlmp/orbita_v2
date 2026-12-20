import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { formatBRL } from '@/lib/money';
import type { ValeSummaryDTO } from '@/types/cards';

export function ValeCard({ vale }: { vale: ValeSummaryDTO | undefined }) {
  const base = vale ? vale.receivedCents || vale.monthlyCents : 1;
  const pct = vale ? Math.min(100, Math.round((vale.spentCents / base) * 100)) : 0;

  return (
    <GlassCard className="p-5">
      <CardHeader
        title="Vale"
        subtitle="Saldo do mês"
        action={
          <Link
            href="/financeiro/vale"
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
          >
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      <div className="grid grid-cols-3 gap-3">
        <div>
          <p className="text-xs text-gray-400">Recebido</p>
          <p className="mt-1 text-lg font-bold text-white">{vale ? formatBRL(vale.receivedCents) : '—'}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Gasto</p>
          <p className="mt-1 text-lg font-bold text-white">{vale ? formatBRL(vale.spentCents) : '—'}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Restante</p>
          <p
            className={`mt-1 text-lg font-bold ${vale && vale.remainingCents < 0 ? 'text-red-300' : 'text-green-300'}`}
          >
            {vale ? formatBRL(vale.remainingCents) : '—'}
          </p>
        </div>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-accent-violet"
          style={{ width: `${pct}%` }}
        />
      </div>
      {vale && vale.credits.length === 0 && (
        <p className="mt-3 text-sm text-gray-400">Vale do mês ainda não lançado.</p>
      )}
      <ul className="mt-4 space-y-3">
        {vale?.byCategory.map(({ category, spentCents }) => (
          <li key={category.id} className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
            <span className="flex-1 text-sm text-gray-200">{category.name}</span>
            <span className="text-sm font-semibold tabular-nums text-white">{formatBRL(spentCents)}</span>
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}
