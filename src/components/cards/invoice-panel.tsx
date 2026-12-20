'use client';

import { ChevronLeft, ChevronRight, Plus, RotateCcw, Trash2, Check } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { SortHeader, sortItems, useSort } from '@/components/ui/sortable';
import { useInvoice } from '@/hooks/cards';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { addMonths, currentMonthKey, formatDateBR, formatDayMonth, monthLong } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { CardDTO, CardPurchaseDTO } from '@/types/cards';
import { PurchaseForm } from './purchase-form';

type Scope = 'one' | 'following' | 'all';
type SortKey = 'date' | 'description' | 'amount';

const sortValue = (purchase: CardPurchaseDTO, key: SortKey): string | number =>
  key === 'date'
    ? purchase.purchaseDate
    : key === 'description'
      ? purchase.description
      : purchase.amountCents;

export function InvoicePanel({ card }: { card: CardDTO }) {
  const [month, setMonth] = useState(currentMonthKey());
  const [buying, setBuying] = useState(false);
  const [deleting, setDeleting] = useState<CardPurchaseDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { data: invoice } = useInvoice(card.id, month);
  const { sort, toggle } = useSort<SortKey>({ key: 'date', dir: 'asc' });
  const purchases = invoice ? sortItems(invoice.purchases, sort, sortValue) : [];

  const togglePaid = useFinanceMutation(
    (paid: boolean) => api(`/api/entries/${invoice?.entry?.id}`, { method: 'PATCH', body: { paid } }),
    (paid) => (paid ? 'Fatura marcada como paga' : 'Fatura reaberta'),
  );
  const removePurchase = useFinanceMutation(
    (scope: Scope) => api(`/api/card-purchases/${deleting?.id}?scope=${scope}`, { method: 'DELETE' }),
    (scope) => (scope === 'one' ? 'Compra excluída' : 'Parcelas excluídas'),
  );

  const confirmDelete = (scope: Scope) => {
    setError(null);
    removePurchase.mutate(scope, {
      onSuccess: () => setDeleting(null),
      onError: (err) => setError(err.message),
    });
  };

  const entry = invoice?.entry;

  return (
    <GlassCard className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IconButton
            aria-label="Fatura anterior"
            className="border border-white/10"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            <ChevronLeft size={16} />
          </IconButton>
          <div>
            <p className="text-xl font-semibold text-white">Fatura {card.name}</p>
            <p className="text-sm text-gray-400">{monthLong(month)}</p>
          </div>
          <IconButton
            aria-label="Próxima fatura"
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
        <Button variant="primary" onClick={() => setBuying(true)}>
          <Plus size={17} /> Nova compra
        </Button>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-gray-400">Valor da fatura</p>
          <p className="mt-1 text-2xl font-bold text-white">{formatBRL(invoice?.totalCents ?? 0)}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-gray-400">Vencimento</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {invoice ? formatDateBR(invoice.dueDate) : '—'}
          </p>
        </div>
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-gray-400">Situação</p>
          {entry ? (
            <div className="mt-1 flex items-center justify-between gap-2">
              <Badge tone={entry.paid ? 'ok' : entry.overdue ? 'danger' : 'warn'}>
                {entry.paid ? 'Paga' : entry.overdue ? 'Vencida' : 'Em aberto'}
              </Badge>
              <Button onClick={() => togglePaid.mutate(!entry.paid)} disabled={togglePaid.isPending}>
                {entry.paid ? <RotateCcw size={15} /> : <Check size={15} />}
                {entry.paid ? 'Reabrir' : 'Marcar como paga'}
              </Button>
            </div>
          ) : (
            <p className="mt-1 text-gray-500">Sem compras</p>
          )}
        </div>
      </div>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-xs text-gray-500">
            <SortHeader label="Data" sortKey="date" sort={sort} onSort={toggle} />
            <SortHeader label="Descrição" sortKey="description" sort={sort} onSort={toggle} />
            <SortHeader label="Valor" sortKey="amount" sort={sort} onSort={toggle} align="right" />
            <th className="pb-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {invoice?.purchases.length === 0 && (
            <tr>
              <td colSpan={4} className="py-8 text-center text-gray-500">
                Nenhuma compra nesta fatura.
              </td>
            </tr>
          )}
          {purchases.map((purchase) => (
            <tr key={purchase.id}>
              <td className="py-3 text-gray-400">{formatDayMonth(purchase.purchaseDate)}</td>
              <td className="py-3">
                <span className="font-medium text-gray-100">{purchase.description}</span>
                {purchase.installmentTotal && (
                  <span className="ml-2">
                    <Badge tone="info">
                      {purchase.installmentNumber}/{purchase.installmentTotal}
                    </Badge>
                  </span>
                )}
              </td>
              <td className="py-3 text-right font-semibold tabular-nums text-gray-100">
                {formatBRL(purchase.amountCents)}
              </td>
              <td className="py-3 text-right">
                <IconButton aria-label="Excluir compra" onClick={() => setDeleting(purchase)}>
                  <Trash2 size={15} />
                </IconButton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <PurchaseForm open={buying} onClose={() => setBuying(false)} card={card} />

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Excluir compra">
        {deleting && (
          <div className="space-y-4">
            <p className="text-gray-300">
              <span className="font-medium text-white">{deleting.description}</span> ·{' '}
              {formatBRL(deleting.amountCents)}
            </p>
            <FormError message={error} />
            {deleting.installmentGroupId ? (
              <div className="flex flex-col gap-2">
                <Button onClick={() => confirmDelete('one')}>Somente esta parcela</Button>
                <Button onClick={() => confirmDelete('following')}>Esta e as seguintes</Button>
                <Button variant="danger" onClick={() => confirmDelete('all')}>
                  Todas as parcelas
                </Button>
              </div>
            ) : (
              <div className="flex justify-end gap-2">
                <Button onClick={() => setDeleting(null)}>Cancelar</Button>
                <Button variant="danger" onClick={() => confirmDelete('one')}>
                  Excluir
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </GlassCard>
  );
}
