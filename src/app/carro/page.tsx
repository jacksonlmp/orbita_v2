'use client';

import Link from 'next/link';
import { ArrowRight, Car, Fuel, Gauge, Pencil, Plus, Wrench } from 'lucide-react';
import { useState } from 'react';
import { StatTile } from '@/components/ui/stat-tile';
import { VehicleForm } from '@/components/car/vehicle-form';
import { VehicleSwitcher } from '@/components/car/vehicle-switcher';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { useCarOverview } from '@/hooks/car';
import { formatDateBR, monthLong, currentMonthKey } from '@/lib/dates';
import { formatBRL } from '@/lib/money';

const formatKm = (value: number) => `${value.toLocaleString('pt-BR')} km`;
const formatDecimal = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export default function CarroPage() {
  const { data } = useCarOverview();
  const [formOpen, setFormOpen] = useState(false);
  const vehicle = data?.vehicle ?? null;
  const financing = data?.financing ?? null;

  return (
    <div className="space-y-4">
      <PageHeader title="Carro" subtitle="Visão Geral" action={vehicle ? <VehicleSwitcher /> : undefined} />

      <GlassCard className="flex flex-wrap items-center justify-between gap-4 p-6">
        {vehicle ? (
          <>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-accent/30 to-accent-violet/30 text-white">
                <Car size={30} />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{vehicle.name}</p>
                <p className="text-base text-gray-300">
                  {vehicle.brand} {vehicle.model}
                  {vehicle.year ? ` · ${vehicle.year}` : ''}
                </p>
                {vehicle.plate && (
                  <span className="mt-1 inline-block rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-sm font-semibold tracking-widest text-gray-200">
                    {vehicle.plate}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm text-gray-400">Quilometragem</p>
                <p className="text-3xl font-bold tabular-nums text-white">{formatKm(vehicle.currentKm)}</p>
              </div>
              <IconButton aria-label="Editar veículo" onClick={() => setFormOpen(true)}>
                <Pencil size={16} />
              </IconButton>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 text-accent">
                <Car size={30} />
              </div>
              <div>
                <p className="text-xl font-semibold text-white">Nenhum veículo cadastrado</p>
                <p className="text-gray-400">
                  Cadastre seu carro para acompanhar km, gasolina e manutenções.
                </p>
              </div>
            </div>
            <Button variant="primary" onClick={() => setFormOpen(true)}>
              <Plus size={17} /> Cadastrar veículo
            </Button>
          </>
        )}
      </GlassCard>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={<Gauge size={22} />}
          label="Km rodados"
          value={vehicle ? formatKm(vehicle.currentKm) : '—'}
          hint="Quilometragem atual"
        />
        <StatTile
          icon={<Fuel size={22} />}
          label={`Gasolina em ${monthLong(currentMonthKey()).split(' ')[0]}`}
          value={formatBRL(data?.fuelMonthCents ?? 0)}
          hint={
            data
              ? `${data.fuelMonthCount} abastec.${data.fuelMonthLiters > 0 ? ` · ${formatDecimal(data.fuelMonthLiters)} L` : ''}`
              : undefined
          }
        />
        <StatTile
          icon={<Gauge size={22} />}
          label="Consumo médio"
          value={data?.kmPerLiter ? `${formatDecimal(data.kmPerLiter)} km/l` : '—'}
          hint={
            data?.pricePerLiterCents ? `Média ${formatBRL(data.pricePerLiterCents)}/L` : 'Informe litros e km'
          }
        />
        <StatTile
          icon={<Wrench size={22} />}
          label="Manutenção no ano"
          value={formatBRL(data?.maintenanceYearCents ?? 0)}
          hint={data ? `${data.maintenanceCount} registro(s) no total` : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <GlassCard className="p-5">
          <CardHeader
            title="Última manutenção"
            action={
              <Link
                href="/carro/manutencao"
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
              >
                Ver tudo <ArrowRight size={12} />
              </Link>
            }
          />
          {data?.lastMaintenance ? (
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-white">{data.lastMaintenance.title}</p>
                  <p className="text-sm text-gray-400">
                    {formatDateBR(data.lastMaintenance.date)}
                    {data.lastMaintenance.km != null ? ` · ${formatKm(data.lastMaintenance.km)}` : ''}
                  </p>
                </div>
                <p className="text-lg font-bold text-white">{formatBRL(data.lastMaintenance.amountCents)}</p>
              </div>
              {data.lastMaintenance.description && (
                <p className="mt-3 line-clamp-3 text-sm text-gray-300">{data.lastMaintenance.description}</p>
              )}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-gray-500">Nenhuma manutenção registrada.</p>
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <CardHeader
            title="Financiamento"
            action={
              <Link
                href="/carro/financiamento"
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
              >
                Ver tudo <ArrowRight size={12} />
              </Link>
            }
          />
          {financing ? (
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-white">{financing.name}</p>
                  <p className="text-sm text-gray-400">
                    {financing.installments}x de {formatBRL(financing.installmentCents)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-white">{formatBRL(financing.remainingCents)}</p>
                  <p className="text-xs text-gray-500">saldo devedor</p>
                </div>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-accent-violet"
                  style={{ width: `${Math.round((financing.paidCount / financing.installments) * 100)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-sm text-gray-400">
                <span>
                  {financing.paidCount}/{financing.installments} parcelas pagas
                </span>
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
              </div>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-gray-500">Nenhum financiamento cadastrado.</p>
          )}
        </GlassCard>
      </div>

      <VehicleForm open={formOpen} onClose={() => setFormOpen(false)} vehicle={vehicle} />
    </div>
  );
}
