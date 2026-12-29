'use client';

import clsx from 'clsx';
import { Check, Pencil, Repeat, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/button';
import { Segmented } from '@/components/ui/form';
import { SortHeader, sortItems, useSort } from '@/components/ui/sortable';
import { GlassCard } from '@/components/ui/glass-card';
import { useCategories, useEntries } from '@/hooks/finance';
import { formatDayMonth, monthLong } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { EntryDTO } from '@/types/finance';
import { AdvanceNote } from './advance-note';
import { DeleteDialog } from './delete-dialog';
import { useTogglePaid } from './pay-dialog';

type StatusFilter = 'all' | 'pending' | 'paid' | 'income';
type SortKey = 'dueDate' | 'description' | 'category' | 'amount' | 'status';

const statusRank = (entry: EntryDTO) =>
  entry.paid ? 3 : entry.overdue ? 0 : entry.type === 'INCOME' ? 2 : 1;

const sortValue = (entry: EntryDTO, key: SortKey): string | number => {
  if (key === 'dueDate') return entry.dueDate;
  if (key === 'description') return entry.description;
  if (key === 'category') return entry.category?.name ?? '';
  if (key === 'amount') return entry.type === 'INCOME' ? entry.amountCents : -entry.amountCents;
  return statusRank(entry);
};

function statusBadge(entry: EntryDTO) {
  if (entry.reserveId) return <Badge tone="ok">{entry.type === 'INCOME' ? 'Resgatado' : 'Guardado'}</Badge>;
  if (entry.type === 'INCOME')
    return <Badge tone={entry.paid ? 'ok' : 'info'}>{entry.paid ? 'Recebido' : 'A receber'}</Badge>;
  if (entry.paid) return <Badge tone="ok">Pago</Badge>;
  if (entry.overdue) return <Badge tone="danger">Vencida</Badge>;
  return <Badge tone="warn">Pendente</Badge>;
}

export function EntryTable({ month, onEdit }: { month: string; onEdit: (entry: EntryDTO) => void }) {
  const { data: entries, isLoading } = useEntries(month);
  const { data: categories } = useCategories();
  const [status, setStatus] = useState<StatusFilter>('all');
  const [categoryId, setCategoryId] = useState('');
  const [deleting, setDeleting] = useState<EntryDTO | null>(null);

  const { toggle: togglePaid, dialog: payDialog } = useTogglePaid((entry) =>
    entry.paid
      ? 'Marcado como pendente'
      : entry.type === 'INCOME'
        ? 'Marcado como recebido'
        : 'Marcado como pago',
  );

  const { sort, toggle } = useSort<SortKey>({ key: 'dueDate', dir: 'asc' });

  const visible = useMemo(() => {
    const filtered = (entries ?? []).filter((entry) => {
      if (categoryId && entry.category?.id !== categoryId) return false;
      if (status === 'pending') return entry.type === 'EXPENSE' && !entry.paid;
      if (status === 'paid') return entry.paid;
      if (status === 'income') return entry.type === 'INCOME';
      return true;
    });
    return sortItems(filtered, sort, sortValue);
  }, [entries, status, categoryId, sort]);

  return (
    <GlassCard className="p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-100">Lançamentos de {monthLong(month)}</h2>
          <p className="mt-1 text-xs text-gray-400">{visible.length} lançamento(s)</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'Todos' },
              { value: 'pending', label: 'Pendentes' },
              { value: 'paid', label: 'Pagos' },
              { value: 'income', label: 'Receitas' },
            ]}
          />
          <select
            aria-label="Filtrar por categoria"
            className="field !h-9 !w-auto"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Todas as categorias</option>
            {categories?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm sm:min-w-[640px]">
          <thead className="max-sm:hidden">
            <tr className="text-xs text-gray-400">
              <SortHeader label="Venc." sortKey="dueDate" sort={sort} onSort={toggle} />
              <SortHeader label="Descrição" sortKey="description" sort={sort} onSort={toggle} />
              <SortHeader
                label="Categoria"
                sortKey="category"
                sort={sort}
                onSort={toggle}
                className="max-lg:hidden"
              />
              <SortHeader label="Valor" sortKey="amount" sort={sort} onSort={toggle} align="right" />
              <SortHeader label="Status" sortKey="status" sort={sort} onSort={toggle} className="pl-4" />
              <th className="pb-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading && (
              <tr>
                <td colSpan={6} className="py-12 text-center text-gray-400">
                  Carregando...
                </td>
              </tr>
            )}
            {!isLoading && visible.length === 0 && (
              <tr>
                <td colSpan={6} className="py-12 text-center text-gray-400">
                  Nenhum lançamento encontrado.
                </td>
              </tr>
            )}
            {visible.map((entry) => (
              <tr
                key={entry.id}
                className="group transition hover:bg-white/[0.03] max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-3 max-sm:py-3"
              >
                <td className="py-3 text-gray-400 max-sm:py-0">{formatDayMonth(entry.dueDate)}</td>
                <td className="py-3 max-sm:order-first max-sm:w-full max-sm:py-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={clsx('font-medium', entry.paid ? 'text-gray-400' : 'text-gray-100')}>
                      {entry.description}
                    </span>
                    {entry.recurringId && (
                      <span title="Recorrente" className="text-gray-400">
                        <Repeat size={12} />
                      </span>
                    )}
                    {entry.cardId && <Badge tone="info">Cartão</Badge>}
                    {entry.reserveId && <Badge tone="info">Reserva</Badge>}
                    {(entry.vehicleTaxId || entry.insuranceId) && <Badge tone="info">Veículo</Badge>}
                    {entry.loanId && (
                      <Badge tone="info">
                        {entry.loanKind === 'FINANCING' ? 'Financiamento' : 'Empréstimo'}
                      </Badge>
                    )}
                    {entry.installmentTotal && (
                      <Badge tone="info">
                        {entry.installmentNumber}/{entry.installmentTotal}
                      </Badge>
                    )}
                  </div>
                  <AdvanceNote entry={entry} />
                </td>
                <td className="py-3 max-lg:hidden">
                  {entry.category ? (
                    <span className="inline-flex items-center gap-2 text-gray-300">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: entry.category.color }}
                      />
                      {entry.category.name}
                    </span>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </td>
                <td
                  className={clsx(
                    'whitespace-nowrap py-3 text-right font-semibold max-sm:py-0',
                    entry.type === 'INCOME' ? 'text-green-300' : 'text-gray-100',
                  )}
                >
                  {entry.type === 'INCOME' ? '+ ' : ''}
                  {formatBRL(entry.amountCents)}
                </td>
                <td className="py-3 pl-4 max-sm:py-0 max-sm:pl-0">{statusBadge(entry)}</td>
                <td className="py-3 max-sm:ml-auto max-sm:py-0">
                  <div className="flex justify-end gap-1">
                    {!entry.reserveId && (
                      <IconButton
                        aria-label={entry.paid ? 'Marcar como pendente' : 'Marcar como pago'}
                        title={
                          entry.paid
                            ? 'Marcar como pendente'
                            : entry.type === 'INCOME'
                              ? 'Marcar como recebido'
                              : 'Marcar como pago'
                        }
                        onClick={() => togglePaid(entry)}
                      >
                        {entry.paid ? <RotateCcw size={16} /> : <Check size={16} />}
                      </IconButton>
                    )}
                    {!entry.reserveId &&
                      !entry.cardId &&
                      !entry.loanId &&
                      !entry.vehicleTaxId &&
                      !entry.insuranceId && (
                        <>
                          <IconButton aria-label="Editar" onClick={() => onEdit(entry)}>
                            <Pencil size={16} />
                          </IconButton>
                          <IconButton aria-label="Excluir" onClick={() => setDeleting(entry)}>
                            <Trash2 size={16} />
                          </IconButton>
                        </>
                      )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DeleteDialog entry={deleting} onClose={() => setDeleting(null)} />
      {payDialog}
    </GlassCard>
  );
}
