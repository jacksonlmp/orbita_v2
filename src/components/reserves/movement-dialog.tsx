'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import { formatBRL, parseMoneyToCents } from '@/lib/money';
import type { MovementKind, ReserveDTO } from '@/types/finance';

export type MovementTarget = { reserve: ReserveDTO; kind: MovementKind };

export function MovementDialog({ target, onClose }: { target: MovementTarget | null; onClose: () => void }) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    setAmount('');
    setDate(todayISO());
    setError(null);
  }, [target]);

  const save = useFinanceMutation(
    ({ id, ...body }: { id: string; kind: MovementKind; amountCents: number; date: string }) =>
      api(`/api/reserves/${id}/movements`, { method: 'POST', body }),
    ({ kind }) => (kind === 'DEPOSIT' ? 'Depósito registrado' : 'Resgate registrado'),
  );

  if (!target) return null;

  const { reserve, kind } = target;
  const deposit = kind === 'DEPOSIT';

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const amountCents = parseMoneyToCents(amount);
    if (!amountCents || amountCents <= 0) return setError('Informe um valor válido');
    save.mutate(
      { id: reserve.id, kind, amountCents, date },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open onClose={onClose} title={deposit ? 'Depositar' : 'Resgatar'}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-gray-300">
          {reserve.name} · {reserve.bank} · {formatBRL(reserve.balanceCents)} guardados.{' '}
          {deposit ? 'O valor sai do seu saldo.' : 'O valor volta para o seu saldo.'}
        </p>
        <Field label="Valor (R$)">
          <MoneyInput className="field" value={amount} onChange={setAmount} autoFocus required />
        </Field>
        <Field label="Data">
          <input
            type="date"
            className="field"
            value={date}
            max={todayISO()}
            onChange={(event) => setDate(event.target.value)}
            required
          />
        </Field>
        <FormError message={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {deposit ? 'Depositar' : 'Resgatar'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
