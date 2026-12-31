import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { formatDateBR, monthLong } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { FuelMonthDTO } from '@/types/car';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="mt-1 text-lg font-bold text-white">{value}</p>
    </div>
  );
}

export function FuelSummary({ month, data }: { month: string; data: FuelMonthDTO | undefined }) {
  const entries = data?.entries ?? [];
  const withLiters = entries.filter((entry) => entry.liters);
  const litersBase = withLiters.reduce((sum, entry) => sum + (entry.liters ?? 0), 0);
  const priceBase = withLiters.reduce((sum, entry) => sum + entry.amountCents, 0);

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="Gasolina"
        subtitle={`Resumo de ${monthLong(month)}`}
        action={
          <Link
            href="/carro/gasolina"
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
          >
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      {data && entries.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">Nenhum abastecimento neste mês.</p>
      ) : (
        <div className="grid gap-x-12 gap-y-4 [@container(min-width:46rem)]:grid-cols-[1fr_1.6fr]">
          <div className="grid grid-cols-2 content-start gap-4">
            <Stat label="Gasto no mês" value={formatBRL(data?.totalCents ?? 0)} />
            <Stat
              label="Litros"
              value={
                litersBase > 0 ? `${litersBase.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L` : '—'
              }
            />
            <Stat
              label="Preço médio/L"
              value={litersBase > 0 ? formatBRL(Math.round(priceBase / litersBase)) : '—'}
            />
            <Stat label="Abastecimentos" value={String(entries.length)} />
          </div>
          <ul className="space-y-3">
            {entries.slice(0, 3).map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-gray-100">{formatDateBR(entry.date)}</p>
                  <p className="text-xs text-gray-400">
                    {entry.liters != null
                      ? `${entry.liters.toLocaleString('pt-BR')} L`
                      : 'Litros não informados'}
                    {entry.km != null ? ` · ${entry.km.toLocaleString('pt-BR')} km` : ''}
                  </p>
                </div>
                <p className="font-semibold tabular-nums text-white">{formatBRL(entry.amountCents)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </GlassCard>
  );
}
