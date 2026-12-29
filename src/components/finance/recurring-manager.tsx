'use client';

import { MoneyInput } from '@/components/ui/money-input';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { Field, FormError, Segmented } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useCategories, useFinanceMutation, useRecurring } from '@/hooks/finance';
import { api } from '@/lib/api';
import { currentMonthKey, monthLong } from '@/lib/dates';
import { centsToInput, formatBRL, parseMoneyToCents } from '@/lib/money';
import type { EntryType, RecurringDTO } from '@/types/finance';

export function RecurringManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: items } = useRecurring();
  const { data: categories } = useCategories();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringDTO | null>(null);
  const [type, setType] = useState<EntryType>('EXPENSE');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState('5');
  const [startMonth, setStartMonth] = useState(currentMonthKey());
  const [categoryId, setCategoryId] = useState('');
  const [endMonth, setEndMonth] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFormOpen(false);
      setError(null);
    }
  }, [open]);

  const openForm = (item: RecurringDTO | null) => {
    setEditing(item);
    setType(item?.type ?? 'EXPENSE');
    setDescription(item?.description ?? '');
    setAmount(item ? centsToInput(item.amountCents) : '');
    setDay(String(item?.dayOfMonth ?? 5));
    setStartMonth(item?.startMonth ?? currentMonthKey());
    setEndMonth(item?.endMonth ?? '');
    setCategoryId(item?.category?.id ?? '');
    setError(null);
    setFormOpen(true);
  };

  const create = useFinanceMutation(
    (payload: Record<string, unknown>) => api('/api/recurring', { method: 'POST', body: payload }),
    'Recorrência criada com sucesso',
  );
  const update = useFinanceMutation(
    ({ id, ...payload }: { id: string } & Record<string, unknown>) =>
      api(`/api/recurring/${id}`, { method: 'PATCH', body: payload }),
    'Recorrência atualizada com sucesso',
  );
  const end = useFinanceMutation(
    (id: string) => api(`/api/recurring/${id}?from=${currentMonthKey()}`, { method: 'DELETE' }),
    'Recorrência encerrada',
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const amountCents = parseMoneyToCents(amount);
    if (!amountCents || amountCents <= 0) return setError('Informe um valor válido');
    const fields = { description, amountCents, dayOfMonth: Number(day), categoryId: categoryId || null };
    const options = {
      onSuccess: () => setFormOpen(false),
      onError: (err: Error) => setError(err.message),
    };
    if (editing) update.mutate({ id: editing.id, ...fields, endMonth: endMonth || null }, options);
    else create.mutate({ ...fields, type, startMonth }, options);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={formOpen && editing ? 'Editar recorrente' : 'Contas recorrentes'}
    >
      {!formOpen ? (
        <div className="space-y-3">
          <ul className="space-y-2">
            {items?.length === 0 && (
              <li className="py-6 text-center text-sm text-gray-400">Nenhuma recorrência cadastrada.</li>
            )}
            {items?.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-gray-100">{item.description}</span>
                    <Badge tone={item.type === 'INCOME' ? 'ok' : 'neutral'}>
                      {item.type === 'INCOME' ? 'Receita' : 'Despesa'}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-400">
                    Todo dia {item.dayOfMonth} · desde {monthLong(item.startMonth)}
                    {item.endMonth ? ` · até ${monthLong(item.endMonth)}` : ''}
                  </p>
                </div>
                <span className="text-sm font-medium text-gray-200">{formatBRL(item.amountCents)}</span>
                <IconButton
                  aria-label={`Editar ${item.description}`}
                  title="Editar"
                  onClick={() => openForm(item)}
                >
                  <Pencil size={16} />
                </IconButton>
                <IconButton
                  aria-label={`Encerrar ${item.description}`}
                  title="Encerrar a partir deste mês"
                  onClick={() =>
                    confirm(`Encerrar "${item.description}" a partir de ${monthLong(currentMonthKey())}?`) &&
                    end.mutate(item.id)
                  }
                >
                  <Trash2 size={16} />
                </IconButton>
              </li>
            ))}
          </ul>
          <Button variant="primary" className="w-full" onClick={() => openForm(null)}>
            <Plus size={16} /> Nova recorrente
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {!editing && (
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
            <Field label="Dia do mês">
              <input
                type="number"
                min={1}
                max={31}
                className="field"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                required
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {editing ? (
              <Field label="Termina em (opcional)">
                <input
                  type="month"
                  className="field"
                  min={editing.startMonth}
                  value={endMonth}
                  onChange={(e) => setEndMonth(e.target.value)}
                />
              </Field>
            ) : (
              <Field label="Começa em">
                <input
                  type="month"
                  className="field"
                  value={startMonth}
                  onChange={(e) => setStartMonth(e.target.value)}
                  required
                />
              </Field>
            )}
            <Field label="Categoria">
              <select className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Sem categoria</option>
                {categories
                  ?.filter((category) => !category.system || category.id === editing?.category?.id)
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </Field>
          </div>
          {editing && (
            <p className="text-xs text-gray-400">
              Alterações valem para os lançamentos em aberto deste mês em diante. Os já pagos não mudam.
            </p>
          )}
          <FormError message={error} />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" onClick={() => setFormOpen(false)}>
              Voltar
            </Button>
            <Button type="submit" variant="primary" disabled={create.isPending || update.isPending}>
              Salvar
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
