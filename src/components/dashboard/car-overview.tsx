import Link from 'next/link';
import { ArrowRight, Car } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { formatDateBR } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { CarOverviewDTO } from '@/types/car';

const formatDecimal = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="mt-1 text-lg font-bold text-white">{value}</p>
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

export function CarSummary({ data }: { data: CarOverviewDTO | undefined }) {
  const vehicle = data?.vehicle ?? null;
  const financing = data?.financing ?? null;

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="Carro"
        subtitle="Veículo selecionado"
        action={
          <Link href="/carro" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white">
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      {!vehicle ? (
        <p className="py-6 text-center text-sm text-gray-400">Nenhum veículo cadastrado.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(8.5rem,100%),1fr))] items-start gap-4 [@container(min-width:56rem)]:grid-cols-[1.3fr_repeat(4,1fr)] [@container(min-width:56rem)]:gap-x-8">
          <div className="col-span-full flex items-center gap-3 [@container(min-width:56rem)]:col-span-1">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white/5 text-white">
              <Car size={20} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-white">{vehicle.name}</p>
              <p className="truncate text-sm text-gray-400">
                {vehicle.brand} {vehicle.model}
                {vehicle.year ? ` · ${vehicle.year}` : ''}
              </p>
              {vehicle.plate && <p className="text-xs tracking-widest text-gray-400">{vehicle.plate}</p>}
            </div>
          </div>
          <Stat label="Km rodados" value={`${vehicle.currentKm.toLocaleString('pt-BR')} km`} />
          <Stat
            label="Gasolina no mês"
            value={formatBRL(data?.fuelMonthCents ?? 0)}
            hint={data && data.fuelMonthLiters > 0 ? `${formatDecimal(data.fuelMonthLiters)} L` : undefined}
          />
          <Stat
            label="Consumo médio"
            value={data?.kmPerLiter ? `${formatDecimal(data.kmPerLiter)} km/l` : '—'}
            hint={data?.pricePerLiterCents ? `${formatBRL(data.pricePerLiterCents)}/L` : undefined}
          />
          <div>
            <p className="text-xs text-gray-400">Financiamento</p>
            {financing ? (
              <>
                <p className="mt-1 text-lg font-bold text-white">{formatBRL(financing.remainingCents)}</p>
                {financing.paidCount === financing.installments ? (
                  <Badge tone="ok">Quitado</Badge>
                ) : (
                  financing.nextDueDate && (
                    <Badge tone={financing.nextOverdue ? 'danger' : 'warn'}>
                      {financing.nextOverdue ? 'Vencida ' : 'Próx. '}
                      {formatDateBR(financing.nextDueDate)}
                    </Badge>
                  )
                )}
              </>
            ) : (
              <p className="mt-1 text-lg font-bold text-white">—</p>
            )}
          </div>
        </div>
      )}
    </GlassCard>
  );
}
