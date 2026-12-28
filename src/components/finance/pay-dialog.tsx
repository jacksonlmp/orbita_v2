'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { MoneyInput } from '@/components/ui/money-input';
import { advanceMessage, isAdvance } from '@/domain/finance/advance';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { currentMonthKey, formatDateBR } from '@/lib/dates';
import { centsToInput, formatBRL, parseMoneyToCents } from '@/lib/money';
import type { EntryDTO } from '@/types/finance';

export function useTogglePaid(message: (entry: EntryDTO) => string) {
  const [advancing, setAdvancing] = useState<EntryDTO | null>(null);
  const mutation = useFinanceMutation(
    (entry: EntryDTO) => api(`/api/entries/${entry.id}`, { method: 'PATCH', body: { paid: !entry.paid } }),
    message,
  );
  const toggle = (entry: EntryDTO) =>
    isAdvance(entry, currentMonthKey()) ? setAdvancing(entry) : mutation.mutate(entry);
  return { toggle, dialog: <PayDialog entry={advancing} onClose={() => setAdvancing(null)} /> };
}

function PayDialog({ entry, onClose }: { entry: EntryDTO | null; onClose: () => void }) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!entry) return;
    setError(null);
    setAmount(centsToInput(entry.amountCents));
  }, [entry]);

  const pay = useFinanceMutation(
    ({ id, paidAmountCents }: { id: string; paidAmountCents: number }) =>
      api(`/api/entries/${id}`, { method: 'PATCH', body: { paid: true, paidAmountCents } }),
    'Parcela antecipada com sucesso',
  );

  if (!entry) return null;

  const paidCents = parseMoneyToCents(amount);
  const difference = paidCents ? advanceMessage(entry.amountCents, paidCents) : null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!paidCents || paidCents <= 0) return setError('Informe um valor válido');
    pay.mutate(
      { id: entry.id, paidAmountCents: paidCents },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open onClose={onClose} title="Antecipar parcela">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-gray-300">
          {entry.description} · parcela {entry.installmentNumber}/{entry.installmentTotal}, que vence em{' '}
          {formatDateBR(entry.dueDate)}. Valor marcado: {formatBRL(entry.amountCents)}.
        </p>
        <Field label="Valor pago (R$)">
          <MoneyInput className="field" value={amount} onChange={setAmount} autoFocus required />
        </Field>
        {difference && (
          <p className="rounded-lg border border-accent/20 bg-accent/10 px-3 py-2 text-xs text-blue-200">
            {difference}
          </p>
        )}
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={pay.isPending}>
            Marcar como paga
          </Button>
        </div>
      </form>
    </Modal>
  );
}
