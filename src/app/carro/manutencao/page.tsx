'use client';

import { Pencil, Plus, Trash2, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { MaintenanceForm } from '@/components/car/maintenance-form';
import { StatTile } from '@/components/ui/stat-tile';
import { Button, IconButton } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { RequireVehicle } from '@/components/car/require-vehicle';
import { VehicleSwitcher } from '@/components/car/vehicle-switcher';
import { Segmented } from '@/components/ui/form';
import { MonthStrip } from '@/components/ui/month-strip';
import { PageHeader } from '@/components/ui/page-header';
import { SortHeader, sortItems, useSort } from '@/components/ui/sortable';
import { useCarMutation, useMaintenance } from '@/hooks/car';
import { api } from '@/lib/api';
import { currentMonthKey, formatDateBR, monthLong } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { MaintenanceDTO } from '@/types/car';

type SortKey = 'date' | 'title' | 'km' | 'amount';

export default function ManutencaoPage() {
  const { data: items } = useMaintenance();
  const [month, setMonth] = useState(currentMonthKey());
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const { sort, toggle } = useSort<SortKey>({ key: 'date', dir: 'desc' });
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceDTO | null>(null);
  const [deleting, setDeleting] = useState<MaintenanceDTO | null>(null);

  const remove = useCarMutation(
    (id: string) => api(`/api/car/maintenance/${id}`, { method: 'DELETE' }),
    'Manutenção excluída',
  );

  const sorted = useMemo(
    () =>
      sortItems(
        (items ?? []).filter((item) => scope === 'all' || item.date.startsWith(month)),
        sort,
        (item, key) => {
          if (key === 'date') return item.date;
          if (key === 'title') return item.title;
          if (key === 'km') return item.km ?? -1;
          return item.amountCents;
        },
      ),
    [items, sort, month, scope],
  );

  const year = String(new Date().getFullYear());
  const total = (items ?? []).reduce((sum, item) => sum + item.amountCents, 0);
  const monthTotal = (items ?? [])
    .filter((item) => item.date.startsWith(month))
    .reduce((sum, item) => sum + item.amountCents, 0);
  const yearTotal = (items ?? [])
    .filter((item) => item.date.startsWith(year))
    .reduce((sum, item) => sum + item.amountCents, 0);

  const openForm = (item: MaintenanceDTO | null) => {
    setEditing(item);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Carro" subtitle="Manutenção" action={<VehicleSwitcher />} />
      <RequireVehicle>
        <MonthStrip
          month={month}
          onSelect={setMonth}
          subtitle="Gasto com manutenção por mês"
          valueOf={(key) =>
            (items ?? [])
              .filter((item) => item.date.startsWith(key))
              .reduce((sum, item) => sum + item.amountCents, 0)
          }
        />

        <div className="flex justify-end">
          <Button variant="primary" onClick={() => openForm(null)}>
            <Plus size={17} /> Nova manutenção
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile icon={<Wrench size={22} />} label="Gasto no mês" value={formatBRL(monthTotal)} />
          <StatTile icon={<Wrench size={22} />} label="Gasto no ano" value={formatBRL(yearTotal)} />
          <StatTile icon={<Wrench size={22} />} label="Gasto total" value={formatBRL(total)} />
          <StatTile icon={<Wrench size={22} />} label="Registros" value={String(items?.length ?? 0)} />
        </div>

        <GlassCard className="p-5">
          <div className="mb-4 flex justify-end">
            <Segmented
              value={scope}
              onChange={setScope}
              options={[
                { value: 'month', label: 'Mês' },
                { value: 'all', label: 'Todas' },
              ]}
            />
          </div>
          {items && sorted.length === 0 ? (
            <p className="py-10 text-center text-gray-500">
              {scope === 'month'
                ? `Nenhuma manutenção em ${monthLong(month)}.`
                : 'Nenhuma manutenção registrada ainda.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="text-xs">
                    <SortHeader label="Data" sortKey="date" sort={sort} onSort={toggle} />
                    <SortHeader label="Manutenção" sortKey="title" sort={sort} onSort={toggle} />
                    <SortHeader label="Km" sortKey="km" sort={sort} onSort={toggle} align="right" />
                    <SortHeader label="Valor" sortKey="amount" sort={sort} onSort={toggle} align="right" />
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sorted.map((item) => (
                    <tr key={item.id} className="align-top">
                      <td className="py-3 pr-4 text-gray-300">{formatDateBR(item.date)}</td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-gray-100">{item.title}</p>
                        {item.description && (
                          <p className="mt-0.5 line-clamp-2 max-w-xl text-gray-400">{item.description}</p>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums text-gray-300">
                        {item.km != null ? item.km.toLocaleString('pt-BR') : '—'}
                      </td>
                      <td className="py-3 pr-4 text-right font-semibold tabular-nums text-gray-100">
                        {formatBRL(item.amountCents)}
                      </td>
                      <td className="py-2 text-right">
                        <div className="flex justify-end gap-0.5">
                          <IconButton aria-label={`Editar ${item.title}`} onClick={() => openForm(item)}>
                            <Pencil size={15} />
                          </IconButton>
                          <IconButton aria-label={`Excluir ${item.title}`} onClick={() => setDeleting(item)}>
                            <Trash2 size={15} />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>

        <MaintenanceForm open={formOpen} onClose={() => setFormOpen(false)} item={editing} />
        <ConfirmDelete
          open={deleting !== null}
          title="Excluir manutenção"
          message={`Excluir "${deleting?.title ?? ''}"? Esta ação não pode ser desfeita.`}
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
