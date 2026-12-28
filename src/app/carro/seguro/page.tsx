'use client';

import clsx from 'clsx';
import { Check, Pencil, Phone, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { InsuranceForm } from '@/components/car/insurance-form';
import { RequireVehicle } from '@/components/car/require-vehicle';
import { VehicleSwitcher } from '@/components/car/vehicle-switcher';
import { AdvanceNote } from '@/components/finance/advance-note';
import { useTogglePaid } from '@/components/finance/pay-dialog';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { Countdown } from '@/components/ui/countdown';
import { GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { useCarMutation, useInsurances } from '@/hooks/car';
import { api } from '@/lib/api';
import { formatDateBR } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { InsuranceDTO } from '@/types/car-insurance';

export default function InsurancePage() {
  const { data: policies } = useInsurances();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InsuranceDTO | null>(null);
  const [deleting, setDeleting] = useState<InsuranceDTO | null>(null);
  const { toggle, dialog } = useTogglePaid((entry) =>
    entry.paid ? 'Parcela marcada como pendente' : 'Parcela marcada como paga',
  );
  const remove = useCarMutation(
    (id: string) => api(`/api/car/insurance/${id}`, { method: 'DELETE' }),
    'Seguro excluído',
  );

  const openForm = (policy: InsuranceDTO | null) => {
    setEditing(policy);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Carro" subtitle="Seguro" action={<VehicleSwitcher />} />
      <RequireVehicle>
        <div className="flex justify-end">
          <Button variant="primary" onClick={() => openForm(null)}>
            <Plus size={17} /> Novo seguro
          </Button>
        </div>
        {policies?.length === 0 && (
          <GlassCard className="p-10 text-center text-gray-500">
            Nenhum seguro cadastrado para este veículo.
          </GlassCard>
        )}
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {policies?.map((policy) => (
            <GlassCard key={policy.id} className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-white">{policy.insurer}</h2>
                  <p className="text-sm text-gray-400">
                    {formatDateBR(policy.startDate)} a {formatDateBR(policy.endDate)}
                  </p>
                  <Countdown date={policy.endDate} />
                </div>
                <div className="flex items-center gap-0.5">
                  {policy.expired && <Badge tone="danger">Vencido</Badge>}
                  <IconButton aria-label={`Editar ${policy.insurer}`} onClick={() => openForm(policy)}>
                    <Pencil size={15} />
                  </IconButton>
                  <IconButton aria-label={`Excluir ${policy.insurer}`} onClick={() => setDeleting(policy)}>
                    <Trash2 size={15} />
                  </IconButton>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-gray-400">Valor do seguro</dt>
                  <dd className="font-semibold text-white">{formatBRL(policy.premiumCents)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-400">Franquia</dt>
                  <dd className="font-semibold text-white">
                    {policy.deductibleCents === null ? '—' : formatBRL(policy.deductibleCents)}
                  </dd>
                </div>
                {policy.policyNumber && (
                  <div>
                    <dt className="text-xs text-gray-400">Apólice</dt>
                    <dd className="text-gray-200">{policy.policyNumber}</dd>
                  </div>
                )}
                {policy.assistancePhone && (
                  <div>
                    <dt className="text-xs text-gray-400">Assistência 24h</dt>
                    <dd>
                      <a
                        href={`tel:${policy.assistancePhone.replace(/[^\d+]/g, '')}`}
                        className="inline-flex items-center gap-1.5 text-blue-300 hover:underline"
                      >
                        <Phone size={13} /> {policy.assistancePhone}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
              {policy.coverage && (
                <p className="whitespace-pre-line text-sm text-gray-400">{policy.coverage}</p>
              )}
              <ul className="divide-y divide-white/5 border-t border-white/10">
                {policy.installments.map((entry) => (
                  <li key={entry.id} className="py-2 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="w-10 text-gray-500">
                        {entry.installmentNumber}/{entry.installmentTotal}
                      </span>
                      <span className={clsx('flex-1', entry.paid ? 'text-gray-500' : 'text-gray-200')}>
                        {formatDateBR(entry.dueDate)}
                      </span>
                      {entry.paid && <Badge tone="ok">Paga</Badge>}
                      {entry.overdue && <Badge tone="danger">Vencida</Badge>}
                      <span className="font-semibold tabular-nums text-gray-100">
                        {formatBRL(entry.amountCents)}
                      </span>
                      <IconButton
                        aria-label={entry.paid ? 'Marcar como pendente' : 'Marcar como paga'}
                        title={entry.paid ? 'Marcar como pendente' : 'Marcar como paga'}
                        onClick={() => toggle(entry)}
                      >
                        {entry.paid ? <RotateCcw size={15} /> : <Check size={15} />}
                      </IconButton>
                    </div>
                    <AdvanceNote entry={entry} />
                  </li>
                ))}
              </ul>
            </GlassCard>
          ))}
        </div>

        <InsuranceForm open={formOpen} policy={editing} onClose={() => setFormOpen(false)} />
        {dialog}
        <ConfirmDelete
          open={deleting !== null}
          title="Excluir seguro"
          message={`Excluir o seguro ${deleting?.insurer ?? ''} e todas as parcelas do fluxo mensal?`}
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
