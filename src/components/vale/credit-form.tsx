'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useValeMutation } from '@/hooks/cards';
import { api } from '@/lib/api';
import { currentMonthKey, todayISO } from '@/lib/dates';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { ValeCreditDTO } from '@/types/cards';

export function ValeCreditForm({
  open,
  onClose,
  month,
  suggestedCents,
  credit,
}: {
  open: boolean;
  onClose: () => void;
  month: string;
  suggestedCents: number;
  credit: ValeCreditDTO | null;
}) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAmount(centsToInput(credit?.amountCents ?? suggestedCents));
    setDate(credit?.date ?? (month === currentMonthKey() ? todayISO() : `${month}-01`));
  }, [open, credit, month, suggestedCents]);

  const save = useValeMutation(
    (payload: { amountCents: number; date: string }) =>
      credit
        ? api(`/api/vale/credits/${credit.id}`, { method: 'PATCH', body: payload })
        : api('/api/vale/credits', { method: 'POST', body: payload }),
    () => (credit ? 'Recebimento atualizado com sucesso' : 'Vale lançado com sucesso'),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const amountCents = parseMoneyToCents(amount);
    if (!amountCents || amountCents <= 0) return setError('Informe um valor válido');
    save.mutate({ amountCents, date }, { onSuccess: onClose, onError: (err) => setError(err.message) });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={credit ? 'Editar recebimento do vale' : 'Lançar vale recebido'}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Data em que caiu">
          <input
            type="date"
            className="field"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            autoFocus
          />
        </Field>
        <Field label="Valor recebido (R$)" hint="Sugerido a partir do valor mensal do vale">
          <input
            className="field"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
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
