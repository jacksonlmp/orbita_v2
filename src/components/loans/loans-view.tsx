'use client';

import { Landmark, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { RequireVehicle } from '@/components/car/require-vehicle';
import { VehicleSwitcher } from '@/components/car/vehicle-switcher';
import { PageHeader } from '@/components/ui/page-header';
import { LoanForm } from '@/components/loans/loan-form';
import { LoanTile } from '@/components/loans/loan-tile';
import { LoanDetails } from '@/components/loans/loan-details';
import { useFinanceMutation } from '@/hooks/finance';
import { useLoans } from '@/hooks/loans';
import { api } from '@/lib/api';
import type { LoanDTO, LoanKind } from '@/types/loans';

const LABELS = {
  LOAN: {
    singular: 'empréstimo',
    capital: 'Empréstimo',
    newLabel: 'Novo empréstimo',
    emptyTitle: 'Nenhum empréstimo cadastrado',
    emptyText:
      'Cadastre um empréstimo e as parcelas aparecem automaticamente no Fluxo Mensal, como uma dívida.',
  },
  FINANCING: {
    singular: 'financiamento',
    capital: 'Financiamento',
    newLabel: 'Novo financiamento',
    emptyTitle: 'Nenhum financiamento cadastrado',
    emptyText:
      'Cadastre o financiamento do veículo e as parcelas aparecem automaticamente no Fluxo Mensal, como uma dívida.',
  },
} as const;

export function LoansView({ kind, title }: { kind: LoanKind; title: string }) {
  const labels = LABELS[kind];
  const { data: loans, isLoading } = useLoans(kind);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<LoanDTO | null>(null);
  const [deleting, setDeleting] = useState<LoanDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remove = useFinanceMutation(
    (id: string) => api(`/api/loans/${id}`, { method: 'DELETE' }),
    `${labels.capital} excluído`,
  );

  const detail = loans?.find((loan) => loan.id === detailId) ?? null;

  const openForm = (loan: LoanDTO | null) => {
    setEditing(loan);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={labels.capital}
        action={kind === 'FINANCING' ? <VehicleSwitcher /> : undefined}
      />
      <RequireVehicle enabled={kind === 'FINANCING'}>
        <div className="flex justify-end">
          <Button variant="primary" onClick={() => openForm(null)}>
            <Plus size={17} /> {labels.newLabel}
          </Button>
        </div>

        {!isLoading && loans?.length === 0 && (
          <GlassCard className="flex flex-col items-center gap-3 p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-accent">
              <Landmark size={26} />
            </div>
            <p className="text-lg font-semibold text-white">{labels.emptyTitle}</p>
            <p className="max-w-sm text-gray-400">{labels.emptyText}</p>
          </GlassCard>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {loans?.map((loan) => (
            <LoanTile
              key={loan.id}
              loan={loan}
              onSelect={() => setDetailId(loan.id)}
              onEdit={() => openForm(loan)}
              onDelete={() => {
                setError(null);
                setDeleting(loan);
              }}
            />
          ))}
        </div>

        <LoanDetails loan={detail} onClose={() => setDetailId(null)} />

        <LoanForm kind={kind} open={formOpen} onClose={() => setFormOpen(false)} loan={editing} />

        <Modal
          open={deleting !== null}
          onClose={() => setDeleting(null)}
          title={`Excluir ${labels.singular}`}
        >
          {deleting && (
            <div className="space-y-4">
              <p className="text-gray-300">
                Excluir <span className="font-medium text-white">{deleting.name}</span> remove todas as
                parcelas, inclusive as já pagas e as do Fluxo Mensal. Esta ação não pode ser desfeita.
              </p>
              <FormError message={error} />
              <div className="flex justify-end gap-2">
                <Button onClick={() => setDeleting(null)}>Cancelar</Button>
                <Button
                  variant="danger"
                  disabled={remove.isPending}
                  onClick={() =>
                    remove.mutate(deleting.id, {
                      onSuccess: () => setDeleting(null),
                      onError: (e) => setError(e.message),
                    })
                  }
                >
                  Excluir {labels.singular}
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </RequireVehicle>
    </div>
  );
}
