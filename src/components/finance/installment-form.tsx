'use client';

import { MoneyInput } from '@/components/ui/money-input';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useCategories, useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { currentMonthKey, todayISO } from '@/lib/dates';
import { formatBRL, parseMoneyToCents } from '@/lib/money';
import { splitInstallments } from '@/domain/finance/installments';

export function InstallmentForm({
  open,
  onClose,
  month,
}: {
  open: boolean;
  onClose: () => void;
  month: string;
}) {
  const { data: categories } = useCategories();
  const [description, setDescription] = useState('');
  const [total, setTotal] = useState('');
  const [count, setCount] = useState('2');
  const [paidCount, setPaidCount] = useState('0');
  const [firstDueDate, setFirstDueDate] = useState(todayISO());
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDescription('');
    setTotal('');
    setCount('2');
    setPaidCount('0');
    setCategoryId('');
    setFirstDueDate(month === currentMonthKey() ? todayISO() : `${month}-10`);
  }, [open, month]);

  const save = useFinanceMutation(
    (payload: Record<string, unknown>) => api('/api/installments', { method: 'POST', body: payload }),
    (payload) => `Parcelamento criado com ${payload.count} parcelas`,
  );

  const preview = useMemo(() => {
    const totalCents = parseMoneyToCents(total);
    const parts = Number(count);
    if (!totalCents || !Number.isInteger(parts) || parts < 2) return null;
    const [first, ...rest] = splitInstallments(totalCents, parts);
    return rest.length && rest[0] !== first
      ? `1ª parcela ${formatBRL(first)} e demais ${formatBRL(rest[0])}`
      : `${parts}x de ${formatBRL(first)}`;
  }, [total, count]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const totalCents = parseMoneyToCents(total);
    if (!totalCents || totalCents <= 0) return setError('Informe um valor válido');
    save.mutate(
      {
        description,
        totalCents,
        count: Number(count),
        paidInstallments: Number(paidCount || 0),
        firstDueDate,
        categoryId: categoryId || null,
      },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Novo parcelamento">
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
            <MoneyInput className="field" placeholder="0,00" value={total} onChange={setTotal} required />
          </Field>
          <Field label="Parcelas">
            <input
              type="number"
              min={2}
              max={60}
              className="field"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              required
            />
          </Field>
        </div>
        <Field label="Parcelas já pagas" hint="Para cadastrar um parcelamento que já está em andamento.">
          <input
            type="number"
            min={0}
            max={Number(count) || 0}
            className="field"
            value={paidCount}
            onChange={(e) => setPaidCount(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Próximo vencimento">
            <input
              type="date"
              className="field"
              value={firstDueDate}
              onChange={(e) => setFirstDueDate(e.target.value)}
              required
            />
          </Field>
          <Field label="Categoria">
            <select className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Sem categoria</option>
              {categories
                ?.filter((category) => !category.system)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </Field>
        </div>
        {preview && (
          <p className="rounded-lg border border-accent/20 bg-accent/10 px-3 py-2 text-xs text-blue-200">
            {preview}
          </p>
        )}
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            Criar parcelas
          </Button>
        </div>
      </form>
    </Modal>
  );
}
