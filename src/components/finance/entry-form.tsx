'use client';

import { MoneyInput } from '@/components/ui/money-input';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError, Segmented } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useCategories, useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { currentMonthKey, todayISO } from '@/lib/dates';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { EntryDTO, EntryType } from '@/types/finance';

interface Props {
  open: boolean;
  onClose: () => void;
  month: string;
  entry?: EntryDTO | null;
  defaultType?: EntryType;
}

const defaultDate = (month: string) => (month === currentMonthKey() ? todayISO() : `${month}-10`);

export function EntryForm({ open, onClose, month, entry, defaultType = 'EXPENSE' }: Props) {
  const { data: categories } = useCategories();
  const [type, setType] = useState<EntryType>(defaultType);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(defaultDate(month));
  const [categoryId, setCategoryId] = useState('');
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (entry) {
      setType(entry.type);
      setDescription(entry.description);
      setAmount(centsToInput(entry.amountCents));
      setDueDate(entry.dueDate);
      setCategoryId(entry.category?.id ?? '');
      setPaid(entry.paid);
    } else {
      setType(defaultType);
      setDescription('');
      setAmount('');
      setDueDate(defaultDate(month));
      setCategoryId('');
      setPaid(false);
    }
  }, [open, entry, defaultType, month]);

  const save = useFinanceMutation(
    (payload: Record<string, unknown>) =>
      entry
        ? api(`/api/entries/${entry.id}`, { method: 'PATCH', body: payload })
        : api('/api/entries', { method: 'POST', body: payload }),
    (payload) =>
      entry
        ? 'Lançamento atualizado com sucesso'
        : payload.type === 'INCOME'
          ? 'Receita adicionada com sucesso'
          : 'Despesa criada com sucesso',
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const amountCents = parseMoneyToCents(amount);
    if (!amountCents || amountCents <= 0) return setError('Informe um valor válido');
    const payload = { type, description, amountCents, dueDate, categoryId: categoryId || null, paid };
    save.mutate(payload, {
      onSuccess: onClose,
      onError: (err) => setError(err.message),
    });
  };

  const title = entry ? 'Editar lançamento' : type === 'INCOME' ? 'Nova receita' : 'Nova conta';

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-4">
        {!entry && (
          <Segmented
            className="w-full"
            value={type}
            onChange={setType}
            options={[
              { value: 'EXPENSE', label: 'Despesa' },
              { value: 'INCOME', label: 'Receita' },
            ]}
          />
        )}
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
            <MoneyInput className="field" placeholder="0,00" value={amount} onChange={setAmount} required />
          </Field>
          <Field label="Vencimento">
            <input
              type="date"
              className="field"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </Field>
        </div>
        <Field label="Categoria">
          <select className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Sem categoria</option>
            {categories
              ?.filter((category) => !category.system || category.id === entry?.category?.id)
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </select>
        </Field>
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input
            type="checkbox"
            checked={paid}
            onChange={(e) => setPaid(e.target.checked)}
            className="h-4 w-4 accent-blue-500"
          />
          {type === 'INCOME' ? 'Já recebido' : 'Já pago'}
        </label>
        {entry?.recurringId && (
          <p className="text-xs text-gray-400">
            Alterações valem apenas para este mês. Edite a recorrência para mudar os próximos.
          </p>
        )}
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
