'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { Field, FormError, Segmented } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useCategories, useFinanceMutation, useRecurring } from '@/hooks/finance';
import { api } from '@/lib/api';
import { currentMonthKey, monthLong } from '@/lib/dates';
import { formatBRL, parseMoneyToCents } from '@/lib/money';
import type { EntryType } from '@/types/finance';

export function RecurringManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: items } = useRecurring();
  const { data: categories } = useCategories();
  const [creating, setCreating] = useState(false);
  const [type, setType] = useState<EntryType>('EXPENSE');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState('5');
  const [startMonth, setStartMonth] = useState(currentMonthKey());
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCreating(false);
      setError(null);
    }
  }, [open]);

  const create = useFinanceMutation(
    (payload: Record<string, unknown>) => api('/api/recurring', { method: 'POST', body: payload }),
    'Recorrência criada com sucesso',
  );
  const end = useFinanceMutation(
    (id: string) => api(`/api/recurring/${id}?from=${currentMonthKey()}`, { method: 'DELETE' }),
    'Recorrência encerrada',
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const amountCents = parseMoneyToCents(amount);
    if (!amountCents || amountCents <= 0) return setError('Informe um valor válido');
    create.mutate(
      { type, description, amountCents, dayOfMonth: Number(day), startMonth, categoryId: categoryId || null },
      {
        onSuccess: () => {
          setCreating(false);
          setDescription('');
          setAmount('');
          setError(null);
        },
        onError: (err) => setError(err.message),
      },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Contas recorrentes">
      {!creating ? (
        <div className="space-y-3">
          <ul className="space-y-2">
            {items?.length === 0 && (
              <li className="py-6 text-center text-sm text-gray-500">Nenhuma recorrência cadastrada.</li>
            )}
            {items?.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-gray-100">{item.description}</span>
                    <Badge tone={item.type === 'INCOME' ? 'ok' : 'neutral'}>
                      {item.type === 'INCOME' ? 'Receita' : 'Despesa'}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500">
                    Todo dia {item.dayOfMonth} · desde {monthLong(item.startMonth)}
                    {item.endMonth ? ` · até ${monthLong(item.endMonth)}` : ''}
                  </p>
                </div>
                <span className="text-sm font-medium text-gray-200">{formatBRL(item.amountCents)}</span>
                <IconButton
                  aria-label={`Encerrar ${item.description}`}
                  title="Encerrar a partir deste mês"
                  onClick={() =>
                    confirm(`Encerrar "${item.description}" a partir de ${monthLong(currentMonthKey())}?`) &&
                    end.mutate(item.id)
                  }
                >
                  <Trash2 size={15} />
                </IconButton>
              </li>
            ))}
          </ul>
          <Button variant="primary" className="w-full" onClick={() => setCreating(true)}>
            <Plus size={16} /> Nova recorrente
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Segmented
            className="w-full"
            value={type}
            onChange={setType}
            options={[
              { value: 'EXPENSE', label: 'Despesa' },
              { value: 'INCOME', label: 'Receita' },
            ]}
          />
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
            <Field label="Começa em">
              <input
                type="month"
                className="field"
                value={startMonth}
                onChange={(e) => setStartMonth(e.target.value)}
                required
              />
            </Field>
            <Field label="Categoria">
              <select className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Sem categoria</option>
                {categories?.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <FormError message={error} />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" onClick={() => setCreating(false)}>
              Voltar
            </Button>
            <Button type="submit" variant="primary" disabled={create.isPending}>
              Salvar
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
