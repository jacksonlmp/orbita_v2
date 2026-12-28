'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useCarMutation } from '@/hooks/car';
import { api } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { InsuranceDTO } from '@/types/car-insurance';

const emptyDraft = () => {
  const today = todayISO();
  return {
    insurer: '',
    policyNumber: '',
    assistancePhone: '',
    startDate: today,
    endDate: `${Number(today.slice(0, 4)) + 1}${today.slice(4)}`.replace('-02-29', '-02-28'),
    premium: '',
    deductible: '',
    coverage: '',
    installments: '1',
    paidInstallments: '0',
    nextDueDate: today,
  };
};

const toDraft = (policy: InsuranceDTO) => ({
  ...emptyDraft(),
  insurer: policy.insurer,
  policyNumber: policy.policyNumber ?? '',
  assistancePhone: policy.assistancePhone ?? '',
  startDate: policy.startDate,
  endDate: policy.endDate,
  premium: centsToInput(policy.premiumCents),
  deductible: policy.deductibleCents === null ? '' : centsToInput(policy.deductibleCents),
  coverage: policy.coverage ?? '',
  nextDueDate: policy.installments.find((entry) => !entry.paid)?.dueDate ?? '',
});

export function InsuranceForm({
  open,
  policy,
  onClose,
}: {
  open: boolean;
  policy: InsuranceDTO | null;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(emptyDraft);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(policy ? toDraft(policy) : emptyDraft());
    setError(null);
  }, [open, policy]);

  const save = useCarMutation(
    (body: Record<string, unknown>) =>
      policy
        ? api(`/api/car/insurance/${policy.id}`, { method: 'PATCH', body })
        : api('/api/car/insurance', { method: 'POST', body }),
    policy ? 'Seguro atualizado' : 'Seguro cadastrado',
  );

  const set = (field: keyof ReturnType<typeof emptyDraft>) => (value: string) =>
    setDraft((current) => ({ ...current, [field]: value }));
  const bind = (field: keyof ReturnType<typeof emptyDraft>) => ({
    className: 'field',
    value: draft[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(field)(event.target.value),
  });
  const hasPending = !policy || policy.installments.some((entry) => !entry.paid);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const premiumCents = parseMoneyToCents(draft.premium);
    if (!premiumCents || premiumCents <= 0) return setError('Informe o valor do seguro');
    save.mutate(
      {
        insurer: draft.insurer,
        policyNumber: draft.policyNumber.trim() || null,
        assistancePhone: draft.assistancePhone.trim() || null,
        startDate: draft.startDate,
        endDate: draft.endDate,
        premiumCents,
        deductibleCents: draft.deductible ? parseMoneyToCents(draft.deductible) : null,
        coverage: draft.coverage.trim() || null,
        ...(hasPending && { nextDueDate: draft.nextDueDate }),
        ...(!policy && {
          installments: Number(draft.installments),
          paidInstallments: Number(draft.paidInstallments || 0),
        }),
      },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={policy ? 'Editar seguro' : 'Novo seguro'} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Seguradora">
          <input {...bind('insurer')} maxLength={60} required autoFocus />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Número da apólice (opcional)">
            <input {...bind('policyNumber')} maxLength={40} />
          </Field>
          <Field label="Telefone da assistência 24h (opcional)">
            <input {...bind('assistancePhone')} maxLength={30} inputMode="tel" />
          </Field>
          <Field label="Início da vigência">
            <input type="date" {...bind('startDate')} required />
          </Field>
          <Field label="Fim da vigência">
            <input type="date" {...bind('endDate')} min={draft.startDate} required />
          </Field>
          <Field label="Valor total do seguro (R$)">
            <MoneyInput className="field" value={draft.premium} onChange={set('premium')} required />
          </Field>
          <Field label="Franquia (R$, opcional)">
            <MoneyInput className="field" value={draft.deductible} onChange={set('deductible')} />
          </Field>
          {!policy && (
            <>
              <Field label="Quantidade de parcelas">
                <input type="number" min={1} max={24} {...bind('installments')} required />
              </Field>
              <Field label="Parcelas já pagas">
                <input type="number" min={0} max={Number(draft.installments)} {...bind('paidInstallments')} />
              </Field>
            </>
          )}
        </div>
        {hasPending && (
          <Field label="Vencimento do próximo boleto">
            <input type="date" {...bind('nextDueDate')} required />
          </Field>
        )}
        <Field label="Coberturas e observações (opcional)">
          <textarea {...bind('coverage')} className="field h-24 resize-none py-3" maxLength={1000} />
        </Field>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
