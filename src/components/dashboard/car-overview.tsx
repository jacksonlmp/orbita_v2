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
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export function CarSummary({ data }: { data: CarOverviewDTO | undefined }) {
  const vehicle = data?.vehicle ?? null;
  const financing = data?.financing ?? null;

  return (
    <GlassCard className="p-5">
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
        <p className="py-6 text-center text-sm text-gray-500">Nenhum veículo cadastrado.</p>
      ) : (
        <div className="grid items-start gap-x-8 gap-y-5 md:grid-cols-2 xl:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent/30 to-accent-violet/30 text-white">
              <Car size={22} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-white">{vehicle.name}</p>
              <p className="truncate text-sm text-gray-400">
                {vehicle.brand} {vehicle.model}
                {vehicle.year ? ` · ${vehicle.year}` : ''}
              </p>
              {vehicle.plate && <p className="text-xs tracking-widest text-gray-500">{vehicle.plate}</p>}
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
