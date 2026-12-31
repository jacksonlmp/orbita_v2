'use client';

import { ChevronLeft, ChevronRight, Pencil, Plus, RotateCcw, Trash2, Check } from 'lucide-react';
import { useState } from 'react';
import { AdvanceNote } from '@/components/finance/advance-note';
import { useTogglePaid } from '@/components/finance/pay-dialog';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { useInvoice } from '@/hooks/cards';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { addMonths, currentMonthKey, formatDateBR, monthLong } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { CardDTO } from '@/types/cards';
import { InvoiceForm } from './invoice-form';

export function InvoicePanel({ card }: { card: CardDTO }) {
  const [month, setMonth] = useState(currentMonthKey());
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: invoice } = useInvoice(card.id, month);
  const { toggle: togglePaid, dialog: payDialog } = useTogglePaid((entry) =>
    entry.paid ? 'Fatura reaberta' : 'Fatura marcada como paga',
  );
  const remove = useFinanceMutation(
    () => api(`/api/cards/${card.id}/invoice?month=${month}`, { method: 'DELETE' }),
    'Fatura excluída',
  );

  const entry = invoice?.entry;

  return (
    <GlassCard className="p-4">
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
              className="h-8 whitespace-nowrap rounded-lg border border-accent/40 bg-accent/15 px-3 text-sm font-medium text-blue-200 hover:bg-accent/25"
            >
              Mês atual
            </button>
          )}
        </div>
        {invoice && !entry && (
          <Button variant="primary" onClick={() => setEditing(true)}>
            <Plus size={16} /> Lançar fatura
          </Button>
        )}
        {entry && !entry.paid && (
          <div className="flex items-center gap-2">
            <Button onClick={() => setEditing(true)}>
              <Pencil size={16} /> Editar valor
            </Button>
            <IconButton
              aria-label="Excluir fatura"
              onClick={() => {
                setError(null);
                setDeleting(true);
              }}
            >
              <Trash2 size={16} />
            </IconButton>
          </div>
        )}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-gray-400">Valor da fatura</p>
          <p className="mt-1 text-2xl font-bold text-white">{formatBRL(invoice?.totalCents ?? 0)}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-gray-400">Vencimento</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {invoice ? formatDateBR(invoice.dueDate) : '—'}
          </p>
        </div>
        <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-gray-400">Situação</p>
          {entry ? (
            <div className="mt-1 flex items-center justify-between gap-2">
              <Badge tone={entry.paid ? 'ok' : entry.overdue ? 'danger' : 'warn'}>
                {entry.paid ? 'Paga' : entry.overdue ? 'Vencida' : 'Em aberto'}
              </Badge>
              <Button onClick={() => togglePaid(entry)}>
                {entry.paid ? <RotateCcw size={16} /> : <Check size={16} />}
                {entry.paid ? 'Reabrir' : 'Marcar como paga'}
              </Button>
            </div>
          ) : (
            <p className="mt-1 text-gray-400">Não lançada</p>
          )}
          {entry && <AdvanceNote entry={entry} />}
        </div>
      </div>

      {payDialog}

      {invoice && (
        <InvoiceForm open={editing} onClose={() => setEditing(false)} card={card} invoice={invoice} />
      )}

      <Modal open={deleting} onClose={() => setDeleting(false)} title="Excluir fatura">
        <div className="space-y-4">
          <p className="text-gray-300">
            Excluir a fatura de {monthLong(month)} remove o lançamento também do Fluxo Mensal.
          </p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button onClick={() => setDeleting(false)}>Cancelar</Button>
            <Button
              variant="danger"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(undefined, {
                  onSuccess: () => setDeleting(false),
                  onError: (err) => setError(err.message),
                })
              }
            >
              Excluir fatura
            </Button>
          </div>
        </div>
      </Modal>
    </GlassCard>
  );
}
