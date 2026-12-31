import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { currentMonthKey, formatDateBR } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { MaintenanceDTO } from '@/types/car';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="mt-1 text-lg font-bold text-white">{value}</p>
    </div>
  );
}

export function MaintenanceSummary({ items }: { items: MaintenanceDTO[] | undefined }) {
  const list = items ?? [];
  const month = currentMonthKey();
  const year = month.slice(0, 4);
  const sum = (filter: (item: MaintenanceDTO) => boolean) =>
    list.filter(filter).reduce((total, item) => total + item.amountCents, 0);

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="Manutenção"
        subtitle="Resumo do veículo selecionado"
        action={
          <Link
            href="/carro/manutencao"
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
          >
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      {items && list.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">Nenhuma manutenção registrada.</p>
      ) : (
        <div className="grid gap-x-12 gap-y-4 [@container(min-width:46rem)]:grid-cols-[1fr_1.6fr]">
          <div className="grid grid-cols-2 content-start gap-4">
            <Stat label="Gasto no mês" value={formatBRL(sum((item) => item.date.startsWith(month)))} />
            <Stat label="Gasto no ano" value={formatBRL(sum((item) => item.date.startsWith(year)))} />
            <Stat label="Gasto total" value={formatBRL(sum(() => true))} />
            <Stat label="Registros" value={String(list.length)} />
          </div>
          <ul className="space-y-3">
            {list.slice(0, 3).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-gray-100">{item.title}</p>
                  <p className="text-xs text-gray-400">
                    {formatDateBR(item.date)}
                    {item.km != null ? ` · ${item.km.toLocaleString('pt-BR')} km` : ''}
                  </p>
                </div>
                <p className="font-semibold tabular-nums text-white">{formatBRL(item.amountCents)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </GlassCard>
  );
}
