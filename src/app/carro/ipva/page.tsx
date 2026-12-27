'use client';

import clsx from 'clsx';
import { Check, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { RequireVehicle } from '@/components/car/require-vehicle';
import { TaxEditForm } from '@/components/car/tax-edit-form';
import { TaxForm } from '@/components/car/tax-form';
import { VehicleSwitcher } from '@/components/car/vehicle-switcher';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { useCarMutation, useVehicleTaxes } from '@/hooks/car';
import { api } from '@/lib/api';
import { formatDateBR } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { VehicleTaxDTO, VehicleTaxKind } from '@/types/car-taxes';
import type { EntryDTO } from '@/types/finance';

const titles: Record<VehicleTaxKind, string> = {
  IPVA: 'IPVA',
  LICENSING: 'Licenciamento',
  FIRE: 'Taxa de bombeiros',
};

export default function IpvaPage() {
  const { data: taxes } = useVehicleTaxes();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VehicleTaxDTO | null>(null);
  const [deleting, setDeleting] = useState<VehicleTaxDTO | null>(null);

  const toggle = useCarMutation(
    (entry: EntryDTO) => api(`/api/entries/${entry.id}`, { method: 'PATCH', body: { paid: !entry.paid } }),
    'Parcela atualizada',
  );
  const remove = useCarMutation(
    (id: string) => api(`/api/car/taxes/${id}`, { method: 'DELETE' }),
    'Lançamento excluído',
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Carro" subtitle="IPVA + Licenciamento" action={<VehicleSwitcher />} />
      <RequireVehicle>
        <div className="flex justify-end">
          <Button variant="primary" onClick={() => setFormOpen(true)}>
            <Plus size={17} /> Novo lançamento
          </Button>
        </div>
        {taxes?.length === 0 && (
          <GlassCard className="p-10 text-center text-gray-500">
            Nenhum IPVA ou licenciamento registrado para este veículo.
          </GlassCard>
        )}
        <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {taxes?.map((tax) => (
            <GlassCard key={tax.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {titles[tax.kind]} {tax.year}
                  </h2>
                  <p className="text-sm text-gray-400">
                    {formatBRL(tax.paidCents)} pagos de {formatBRL(tax.totalCents)}
                  </p>
                </div>
                <div className="flex gap-0.5">
                  <IconButton
                    aria-label={`Editar ${titles[tax.kind]} ${tax.year}`}
                    title="Editar"
                    onClick={() => setEditing(tax)}
                  >
                    <Pencil size={15} />
                  </IconButton>
                  <IconButton
                    aria-label={`Excluir ${titles[tax.kind]} ${tax.year}`}
                    onClick={() => setDeleting(tax)}
                  >
                    <Trash2 size={15} />
                  </IconButton>
                </div>
              </div>
              <ul className="mt-3 divide-y divide-white/5">
                {tax.installments.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3 py-2 text-sm">
                    <span className="w-10 text-gray-500">
                      {entry.installmentNumber}/{entry.installmentTotal}
                    </span>
                    <span className={clsx('flex-1', entry.paid ? 'text-gray-500' : 'text-gray-200')}>
                      {formatDateBR(entry.dueDate)}
                    </span>
                    {entry.paid && <Badge tone="ok">Pago</Badge>}
                    {entry.overdue && <Badge tone="danger">Vencida</Badge>}
                    <span className="font-semibold tabular-nums text-gray-100">
                      {formatBRL(entry.amountCents)}
                    </span>
                    <IconButton
                      aria-label={entry.paid ? 'Marcar como pendente' : 'Marcar como pago'}
                      title={entry.paid ? 'Marcar como pendente' : 'Marcar como pago'}
                      disabled={toggle.isPending}
                      onClick={() => toggle.mutate(entry)}
                    >
                      {entry.paid ? <RotateCcw size={15} /> : <Check size={15} />}
                    </IconButton>
                  </li>
                ))}
              </ul>
            </GlassCard>
          ))}
        </div>

        <TaxForm open={formOpen} onClose={() => setFormOpen(false)} />
        <TaxEditForm
          tax={editing}
          title={editing ? `Editar ${titles[editing.kind]}` : ''}
          onClose={() => setEditing(null)}
        />
        <ConfirmDelete
          open={deleting !== null}
          title="Excluir lançamento"
          message={`Excluir ${deleting ? `${titles[deleting.kind]} ${deleting.year}` : ''} e todas as parcelas do fluxo mensal?`}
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
