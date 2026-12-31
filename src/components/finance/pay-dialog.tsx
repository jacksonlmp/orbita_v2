'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { MoneyInput } from '@/components/ui/money-input';
import { isAdvance, needsPaidAmount, paidAmountMessage } from '@/domain/finance/advance';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { currentMonthKey, formatDateBR } from '@/lib/dates';
import { centsToInput, formatBRL, parseMoneyToCents } from '@/lib/money';
import type { EntryDTO } from '@/types/finance';

export function useTogglePaid(message: (entry: EntryDTO) => string) {
  const [paying, setPaying] = useState<EntryDTO | null>(null);
  const mutation = useFinanceMutation(
    (entry: EntryDTO) => api(`/api/entries/${entry.id}`, { method: 'PATCH', body: { paid: !entry.paid } }),
    message,
  );
  const toggle = (entry: EntryDTO) =>
    needsPaidAmount(entry, currentMonthKey()) ? setPaying(entry) : mutation.mutate(entry);
  return { toggle, dialog: <PayDialog entry={paying} onClose={() => setPaying(null)} /> };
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
    'Pagamento confirmado',
  );

  if (!entry) return null;

  const paidCents = parseMoneyToCents(amount);
  const isCardInvoice = entry.cardId !== null;
  const difference = paidCents ? paidAmountMessage(entry.amountCents, paidCents, isCardInvoice) : null;
  const title = isCardInvoice
    ? 'Pagar fatura'
    : isAdvance(entry, currentMonthKey())
      ? 'Antecipar parcela'
      : 'Pagar parcela';

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!paidCents || paidCents <= 0) return setError('Informe um valor válido');
    pay.mutate(
      { id: entry.id, paidAmountCents: paidCents },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-gray-300">
          {entry.description}
          {!isCardInvoice && ` · parcela ${entry.installmentNumber}/${entry.installmentTotal}`}, que vence em{' '}
          {formatDateBR(entry.dueDate)}. {isCardInvoice ? 'Valor da fatura' : 'Valor marcado'}:{' '}
          {formatBRL(entry.amountCents)}.
        </p>
        <Field label="Valor que será pago (R$)">
          <MoneyInput className="field" value={amount} onChange={setAmount} autoFocus required />
        </Field>
        {difference && (
          <p className="rounded-lg border border-accent/20 bg-accent/10 px-3 py-2 text-xs text-blue-200">
            {difference}
            {isCardInvoice && ' A diferença não será lançada em outra fatura.'}
          </p>
        )}
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={pay.isPending}>
            Confirmar pagamento
          </Button>
        </div>
      </form>
    </Modal>
  );
}
