import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { Countdown } from '@/components/ui/countdown';
import { formatDateBR } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { InsuranceDTO } from '@/types/car-insurance';

export function InsuranceSummary({ policies }: { policies: InsuranceDTO[] | undefined }) {
  const policy = policies?.find((item) => !item.expired) ?? policies?.[0];
  const next = policy?.installments.find((entry) => !entry.paid);

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="Seguro"
        subtitle="Veículo selecionado"
        action={
          <Link
            href="/carro/seguro"
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
          >
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      {!policy ? (
        <p className="py-6 text-center text-sm text-gray-400">Nenhum seguro cadastrado.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(9.5rem,100%),1fr))] gap-4">
          <div>
            <p className="text-xs text-gray-400">Seguradora</p>
            <p className="mt-1 text-lg font-bold text-white">{policy.insurer}</p>
            <Countdown date={policy.endDate} />
          </div>
          <div>
            <p className="text-xs text-gray-400">Próximo boleto</p>
            <p className="mt-1 text-lg font-bold text-white">{next ? formatBRL(next.amountCents) : '—'}</p>
            <p className="text-xs text-gray-400">{next ? formatDateBR(next.dueDate) : 'Tudo pago'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Assistência 24h</p>
            <p className="mt-1 text-lg font-bold text-white">{policy.assistancePhone ?? '—'}</p>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
