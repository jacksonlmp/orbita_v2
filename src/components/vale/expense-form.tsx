'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useValeCategories, useValeMutation } from '@/hooks/cards';
import { api } from '@/lib/api';
import { currentMonthKey, todayISO } from '@/lib/dates';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { ValeExpenseDTO } from '@/types/cards';

const defaultDate = (month: string) => (month === currentMonthKey() ? todayISO() : `${month}-01`);

export function ValeExpenseForm({
  open,
  onClose,
  month,
  expense,
}: {
  open: boolean;
  onClose: () => void;
  month: string;
  expense: ValeExpenseDTO | null;
}) {
  const { data: categories } = useValeCategories();
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(defaultDate(month));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setCategoryId(expense?.category.id ?? categories?.[0]?.id ?? '');
    setDescription(expense?.description ?? '');
    setAmount(expense ? centsToInput(expense.amountCents) : '');
    setDate(expense?.date ?? defaultDate(month));
  }, [open, expense, month, categories]);

  const save = useValeMutation(
    (payload: Record<string, unknown>) =>
      expense
        ? api(`/api/vale/expenses/${expense.id}`, { method: 'PATCH', body: payload })
        : api('/api/vale/expenses', { method: 'POST', body: payload }),
    () => (expense ? 'Gasto atualizado com sucesso' : 'Gasto do vale lançado com sucesso'),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const amountCents = parseMoneyToCents(amount);
    if (!amountCents || amountCents <= 0) return setError('Informe um valor válido');
    save.mutate(
      { categoryId, description, amountCents, date },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={expense ? 'Editar gasto' : 'Novo gasto do vale'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Categoria">
          <select
            className="field"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            {categories?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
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
          <Field label="Valor (R$)">
            <input
              className="field"
              inputMode="decimal"
              placeholder="0,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </Field>
          <Field label="Data">
            <input
              type="date"
              className="field"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </Field>
        </div>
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
