'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { formatDateBR, monthLong } from '@/lib/dates';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { CardDTO, InvoiceDTO } from '@/types/cards';

export function InvoiceForm({
  open,
  onClose,
  card,
  invoice,
}: {
  open: boolean;
  onClose: () => void;
  card: CardDTO;
  invoice: InvoiceDTO;
}) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAmount(invoice.entry ? centsToInput(invoice.entry.amountCents) : '');
  }, [open, invoice]);

  const save = useFinanceMutation(
    (amountCents: number) =>
      api(`/api/cards/${card.id}/invoice?month=${invoice.month}`, { method: 'PUT', body: { amountCents } }),
    invoice.entry ? 'Fatura atualizada' : 'Fatura lançada',
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const amountCents = parseMoneyToCents(amount);
    if (!amountCents || amountCents <= 0) return setError('Informe um valor válido');
    save.mutate(amountCents, { onSuccess: onClose, onError: (err) => setError(err.message) });
  };

  return (
    <Modal open={open} onClose={onClose} title={invoice.entry ? 'Editar fatura' : 'Lançar fatura'}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-gray-300">
          {card.name} · {monthLong(invoice.month)}, vence em {formatDateBR(invoice.dueDate)}.
        </p>
        <Field label="Valor da fatura (R$)">
          <MoneyInput
            className="field"
            placeholder="0,00"
            value={amount}
            onChange={setAmount}
            autoFocus
            required
          />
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
