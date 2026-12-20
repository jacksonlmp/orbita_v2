'use client';

import { Droplets, Fuel, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { FuelForm } from '@/components/car/fuel-form';
import { StatTile } from '@/components/ui/stat-tile';
import { Button, IconButton } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { MonthStrip, stripRange } from '@/components/ui/month-strip';
import { RequireVehicle } from '@/components/car/require-vehicle';
import { VehicleSwitcher } from '@/components/car/vehicle-switcher';
import { PageHeader } from '@/components/ui/page-header';
import { SortHeader, sortItems, useSort } from '@/components/ui/sortable';
import { useCarMutation, useFuelFlow, useFuelMonth } from '@/hooks/car';
import { api } from '@/lib/api';
import { currentMonthKey, formatDateBR, monthLong } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { FuelEntryDTO } from '@/types/car';

type SortKey = 'date' | 'amount' | 'liters' | 'price' | 'km';

const pricePerLiter = (entry: FuelEntryDTO) =>
  entry.liters ? Math.round(entry.amountCents / entry.liters) : null;

export default function GasolinaPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const { from, to } = stripRange(month);
  const { data: flow } = useFuelFlow(from, to);
  const { data: monthData } = useFuelMonth(month);
  const { sort, toggle } = useSort<SortKey>({ key: 'date', dir: 'desc' });
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FuelEntryDTO | null>(null);
  const [deleting, setDeleting] = useState<FuelEntryDTO | null>(null);

  const remove = useCarMutation(
    (id: string) => api(`/api/car/fuel/${id}`, { method: 'DELETE' }),
    'Abastecimento excluído',
  );

  const sorted = useMemo(
    () =>
      sortItems(monthData?.entries ?? [], sort, (entry, key) => {
        if (key === 'date') return entry.date;
        if (key === 'amount') return entry.amountCents;
        if (key === 'liters') return entry.liters ?? -1;
        if (key === 'price') return pricePerLiter(entry) ?? -1;
        return entry.km ?? -1;
      }),
    [monthData, sort],
  );

  const liters = monthData?.liters ?? 0;
  const total = monthData?.totalCents ?? 0;
  const litersWithPrice = (monthData?.entries ?? []).filter((entry) => entry.liters);
  const priceBase = litersWithPrice.reduce((sum, entry) => sum + entry.amountCents, 0);
  const priceLiters = litersWithPrice.reduce((sum, entry) => sum + (entry.liters ?? 0), 0);

  const openForm = (entry: FuelEntryDTO | null) => {
    setEditing(entry);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Carro" subtitle="Gasolina" action={<VehicleSwitcher />} />
      <RequireVehicle>
        <MonthStrip
          month={month}
          onSelect={setMonth}
          subtitle="Gasto com gasolina por mês"
          valueOf={(key) => flow?.find((point) => point.month === key)?.totalCents ?? 0}
        />

        <div className="flex justify-end">
          <Button variant="primary" onClick={() => openForm(null)}>
            <Plus size={17} /> Novo abastecimento
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile icon={<Fuel size={22} />} label="Gasto no mês" value={formatBRL(total)} />
          <StatTile
            icon={<Droplets size={22} />}
            label="Litros no mês"
            value={liters > 0 ? `${liters.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L` : '—'}
          />
          <StatTile
            icon={<Receipt size={22} />}
            label="Preço médio por litro"
            value={priceLiters > 0 ? formatBRL(Math.round(priceBase / priceLiters)) : '—'}
          />
          <StatTile
            icon={<Fuel size={22} />}
            label="Abastecimentos"
            value={String(monthData?.entries.length ?? 0)}
          />
        </div>

        <GlassCard className="p-5">
          {monthData && monthData.entries.length === 0 ? (
            <p className="py-10 text-center text-gray-500">Nenhum abastecimento em {monthLong(month)}.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="text-xs">
                    <SortHeader label="Data" sortKey="date" sort={sort} onSort={toggle} />
                    <SortHeader label="Valor" sortKey="amount" sort={sort} onSort={toggle} align="right" />
                    <SortHeader label="Litros" sortKey="liters" sort={sort} onSort={toggle} align="right" />
                    <SortHeader label="R$/litro" sortKey="price" sort={sort} onSort={toggle} align="right" />
                    <SortHeader label="Km" sortKey="km" sort={sort} onSort={toggle} align="right" />
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sorted.map((entry) => {
                    const price = pricePerLiter(entry);
                    return (
                      <tr key={entry.id}>
                        <td className="py-3 pr-4 text-gray-300">{formatDateBR(entry.date)}</td>
                        <td className="py-3 pr-4 text-right font-semibold tabular-nums text-gray-100">
                          {formatBRL(entry.amountCents)}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-gray-300">
                          {entry.liters != null ? entry.liters.toLocaleString('pt-BR') : '—'}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-gray-300">
                          {price != null ? formatBRL(price) : '—'}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-gray-300">
                          {entry.km != null ? entry.km.toLocaleString('pt-BR') : '—'}
                        </td>
                        <td className="py-2 text-right">
                          <div className="flex justify-end gap-0.5">
                            <IconButton aria-label="Editar abastecimento" onClick={() => openForm(entry)}>
                              <Pencil size={15} />
                            </IconButton>
                            <IconButton aria-label="Excluir abastecimento" onClick={() => setDeleting(entry)}>
                              <Trash2 size={15} />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>

        <FuelForm open={formOpen} onClose={() => setFormOpen(false)} item={editing} />
        <ConfirmDelete
          open={deleting !== null}
          title="Excluir abastecimento"
          message={`Excluir o abastecimento de ${deleting ? formatBRL(deleting.amountCents) : ''}? Esta ação não pode ser desfeita.`}
          pending={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={(onError) =>
            deleting &&
            remove.mutate(deleting.id, {
              onSuccess: () => setDeleting(null),
              onError: (e) => onError(e.message),
            })
          }
        />
      </RequireVehicle>
    </div>
  );
}
