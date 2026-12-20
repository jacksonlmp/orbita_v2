'use client';

import { ChevronLeft, ChevronRight, HandCoins, Pencil, Plus, Tags, Trash2, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { SortHeader, sortItems, useSort } from '@/components/ui/sortable';
import { PageHeader } from '@/components/ui/page-header';
import { ValeCategoryManager } from '@/components/vale/category-manager';
import { ValeExpenseForm } from '@/components/vale/expense-form';
import { useVale, useValeMutation } from '@/hooks/cards';
import { api } from '@/lib/api';
import { addMonths, currentMonthKey, formatDayMonth, monthLong } from '@/lib/dates';
import { centsToInput, formatBRL, parseMoneyToCents } from '@/lib/money';
import type { ValeCreditDTO, ValeExpenseDTO } from '@/types/cards';
import { ValeCreditForm } from '@/components/vale/credit-form';

type SortKey = 'date' | 'description' | 'category' | 'amount';

const sortValue = (expense: ValeExpenseDTO, key: SortKey): string | number =>
  key === 'date'
    ? expense.date
    : key === 'description'
      ? expense.description
      : key === 'category'
        ? expense.category.name
        : expense.amountCents;

export default function ValePage() {
  const [month, setMonth] = useState(currentMonthKey());
  const { data } = useVale(month);
  const { sort, toggle } = useSort<SortKey>({ key: 'date', dir: 'desc' });
  const sortedExpenses = data ? sortItems(data.expenses, sort, sortValue) : [];
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [editing, setEditing] = useState<ValeExpenseDTO | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [monthlyOpen, setMonthlyOpen] = useState(false);
  const [creditOpen, setCreditOpen] = useState(false);
  const [editingCredit, setEditingCredit] = useState<ValeCreditDTO | null>(null);
  const [monthlyValue, setMonthlyValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const removeCredit = useValeMutation(
    (id: string) => api(`/api/vale/credits/${id}`, { method: 'DELETE' }),
    'Recebimento excluído',
  );
  const removeExpense = useValeMutation(
    (id: string) => api(`/api/vale/expenses/${id}`, { method: 'DELETE' }),
    'Gasto excluído',
  );
  const saveMonthly = useValeMutation(
    (monthlyCents: number) => api('/api/vale', { method: 'PUT', body: { monthlyCents } }),
    'Valor sugerido do vale atualizado',
  );

  useEffect(() => {
    if (monthlyOpen && data) {
      setMonthlyValue(centsToInput(data.monthlyCents));
      setError(null);
    }
  }, [monthlyOpen, data]);

  const pct = data
    ? Math.min(100, Math.round((data.spentCents / (data.receivedCents || data.monthlyCents)) * 100))
    : 0;

  const submitMonthly = (event: React.FormEvent) => {
    event.preventDefault();
    const cents = parseMoneyToCents(monthlyValue);
    if (!cents || cents <= 0) return setError('Informe um valor válido');
    saveMonthly.mutate(cents, {
      onSuccess: () => setMonthlyOpen(false),
      onError: (e) => setError(e.message),
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Financeiro" subtitle="Vale" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IconButton
            aria-label="Mês anterior"
            className="border border-white/10"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            <ChevronLeft size={16} />
          </IconButton>
          <p className="min-w-44 text-center text-xl font-semibold text-white">{monthLong(month)}</p>
          <IconButton
            aria-label="Próximo mês"
            className="border border-white/10"
            onClick={() => setMonth(addMonths(month, 1))}
          >
            <ChevronRight size={16} />
          </IconButton>
          {month !== currentMonthKey() && (
            <button
              onClick={() => setMonth(currentMonthKey())}
              className="h-8 rounded-lg border border-accent/40 bg-accent/15 px-3 text-sm font-medium text-blue-200 hover:bg-accent/25"
            >
              Mês atual
            </button>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={() => setCategoriesOpen(true)}>
            <Tags size={16} /> Categorias
          </Button>
          <Button
            onClick={() => {
              setEditingCredit(null);
              setCreditOpen(true);
            }}
          >
            <HandCoins size={16} /> Lançar vale
          </Button>
          <Button onClick={() => setMonthlyOpen(true)}>
            <Wallet size={16} /> Valor sugerido
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setExpenseOpen(true);
            }}
          >
            <Plus size={17} /> Novo gasto
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Recebido no mês</p>
          <p className="mt-2 text-3xl font-bold text-white">{data ? formatBRL(data.receivedCents) : '—'}</p>
          {data && data.credits.length === 0 && (
            <p className="mt-2 text-sm text-gray-400">
              Vale deste mês ainda não lançado · sugerido {formatBRL(data.monthlyCents)}
            </p>
          )}
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Gasto</p>
          <p className="mt-2 text-3xl font-bold text-white">{data ? formatBRL(data.spentCents) : '—'}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-accent-violet"
              style={{ width: `${pct}%` }}
            />
          </div>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Saldo restante</p>
          <p
            className={`mt-2 text-3xl font-bold ${data && data.remainingCents < 0 ? 'text-red-300' : 'text-green-300'}`}
          >
            {data ? formatBRL(data.remainingCents) : '—'}
          </p>
        </GlassCard>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data?.byCategory.map(({ category, spentCents }) => (
          <GlassCard key={category.id} className="p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium text-gray-100">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: category.color }} />
                {category.name}
              </span>
              <span className="text-lg font-bold text-white">{formatBRL(spentCents)}</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full"
                style={{
                  backgroundColor: category.color,
                  width: `${Math.min(100, Math.round((spentCents / (data.receivedCents || data.monthlyCents)) * 100))}%`,
                }}
              />
            </div>
            <p className="mt-2 text-sm text-gray-400">
              {Math.round((spentCents / (data.receivedCents || data.monthlyCents)) * 100)}% do vale recebido
            </p>
          </GlassCard>
        ))}
      </div>

      {data && data.credits.length > 0 && (
        <GlassCard className="p-5">
          <h3 className="mb-3 text-lg font-semibold text-white">Vale recebido em {monthLong(month)}</h3>
          <ul className="divide-y divide-white/5">
            {data.credits.map((credit) => (
              <li key={credit.id} className="flex items-center gap-4 py-2.5">
                <span className="w-16 text-gray-400">{formatDayMonth(credit.date)}</span>
                <span className="flex-1 font-medium text-gray-100">Vale</span>
                <span className="font-semibold tabular-nums text-green-300">
                  + {formatBRL(credit.amountCents)}
                </span>
                <div className="flex gap-0.5">
                  <IconButton
                    aria-label="Editar recebimento"
                    onClick={() => {
                      setEditingCredit(credit);
                      setCreditOpen(true);
                    }}
                  >
                    <Pencil size={15} />
                  </IconButton>
                  <IconButton
                    aria-label="Excluir recebimento"
                    onClick={() =>
                      confirm('Excluir este recebimento do vale?') && removeCredit.mutate(credit.id)
                    }
                  >
                    <Trash2 size={15} />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        </GlassCard>
      )}

      <GlassCard className="p-5">
        <h3 className="mb-4 text-lg font-semibold text-white">Gastos de {monthLong(month)}</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="text-xs text-gray-500">
                <SortHeader label="Data" sortKey="date" sort={sort} onSort={toggle} />
                <SortHeader label="Descrição" sortKey="description" sort={sort} onSort={toggle} />
                <SortHeader label="Categoria" sortKey="category" sort={sort} onSort={toggle} />
                <SortHeader label="Valor" sortKey="amount" sort={sort} onSort={toggle} align="right" />
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data?.expenses.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-500">
                    Nenhum gasto lançado neste mês.
                  </td>
                </tr>
              )}
              {sortedExpenses.map((expense) => (
                <tr key={expense.id}>
                  <td className="py-3 text-gray-400">{formatDayMonth(expense.date)}</td>
                  <td className="py-3 font-medium text-gray-100">{expense.description}</td>
                  <td className="py-3">
                    <span className="inline-flex items-center gap-2 text-gray-300">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: expense.category.color }}
                      />
                      {expense.category.name}
                    </span>
                  </td>
                  <td className="py-3 text-right font-semibold tabular-nums text-gray-100">
                    {formatBRL(expense.amountCents)}
                  </td>
                  <td className="py-3">
                    <div className="flex justify-end gap-0.5">
                      <IconButton
                        aria-label="Editar"
                        onClick={() => {
                          setEditing(expense);
                          setExpenseOpen(true);
                        }}
                      >
                        <Pencil size={15} />
                      </IconButton>
                      <IconButton
                        aria-label="Excluir"
                        onClick={() => confirm('Excluir este gasto?') && removeExpense.mutate(expense.id)}
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <ValeExpenseForm
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        month={month}
        expense={editing}
      />
      <ValeCreditForm
        open={creditOpen}
        onClose={() => setCreditOpen(false)}
        month={month}
        suggestedCents={data?.monthlyCents ?? 125000}
        credit={editingCredit}
      />
      <ValeCategoryManager open={categoriesOpen} onClose={() => setCategoriesOpen(false)} />

      <Modal open={monthlyOpen} onClose={() => setMonthlyOpen(false)} title="Valor sugerido do vale">
        <form onSubmit={submitMonthly} className="space-y-4">
          <Field label="Valor sugerido por mês (R$)">
            <input
              className="field"
              inputMode="decimal"
              value={monthlyValue}
              onChange={(e) => setMonthlyValue(e.target.value)}
              autoFocus
            />
          </Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setMonthlyOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={saveMonthly.isPending}>
              Salvar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
