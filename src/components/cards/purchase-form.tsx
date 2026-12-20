'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import { formatBRL, parseMoneyToCents } from '@/lib/money';
import { buildCardInstallments } from '@/domain/finance/cards';
import { monthLong } from '@/lib/dates';
import type { CardDTO } from '@/types/cards';

export function PurchaseForm({
  open,
  onClose,
  card,
}: {
  open: boolean;
  onClose: () => void;
  card: CardDTO | null;
}) {
  const [description, setDescription] = useState('');
  const [total, setTotal] = useState('');
  const [count, setCount] = useState('1');
  const [purchaseDate, setPurchaseDate] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDescription('');
    setTotal('');
    setCount('1');
    setPurchaseDate(todayISO());
  }, [open]);

  const save = useFinanceMutation(
    (payload: Record<string, unknown>) =>
      api(`/api/cards/${card?.id}/purchases`, { method: 'POST', body: payload }),
    (payload) =>
      Number(payload.count) > 1 ? 'Compra parcelada lançada na fatura' : 'Compra lançada na fatura',
  );

  const preview = useMemo(() => {
    const totalCents = parseMoneyToCents(total);
    const parts = Number(count);
    if (!card || !totalCents || !Number.isInteger(parts) || parts < 1 || !purchaseDate) return null;
    const plan = buildCardInstallments({
      totalCents,
      count: parts,
      purchaseDate,
      closingDay: card.closingDay,
      dueDay: card.dueDay,
    });
    const first = plan[0];
    const last = plan[plan.length - 1];
    const amount =
      parts > 1
        ? `${parts}x de ${formatBRL(plan[plan.length - 1].amountCents)}`
        : formatBRL(first.amountCents);
    return `${amount} · 1ª parcela na fatura de ${monthLong(first.invoiceMonth)}${parts > 1 ? ` até ${monthLong(last.invoiceMonth)}` : ''}`;
  }, [total, count, purchaseDate, card]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const totalCents = parseMoneyToCents(total);
    if (!totalCents || totalCents <= 0) return setError('Informe um valor válido');
    save.mutate(
      { description, totalCents, count: Number(count), purchaseDate },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={`Nova compra · ${card?.name ?? ''}`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Descrição">
          <input
            className="field"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor total (R$)">
            <input
              className="field"
              inputMode="decimal"
              placeholder="0,00"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              required
            />
          </Field>
          <Field label="Parcelas">
            <input
              type="number"
              min={1}
              max={60}
              className="field"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              required
            />
          </Field>
        </div>
        <Field label="Data da compra">
          <input
            type="date"
            className="field"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            required
          />
        </Field>
        {preview && (
          <p className="rounded-lg border border-accent/20 bg-accent/10 px-3 py-2 text-sm text-blue-200">
            {preview}
          </p>
        )}
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            Lançar compra
          </Button>
        </div>
      </form>
    </Modal>
  );
}
