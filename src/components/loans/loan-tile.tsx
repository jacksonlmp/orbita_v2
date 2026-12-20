import { Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/button';
import { formatDateBR } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { LoanDTO } from '@/types/loans';

export function LoanTile({
  loan,
  onSelect,
  onEdit,
  onDelete,
}: {
  loan: LoanDTO;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const pct = Math.round((loan.paidCount / loan.installments) * 100);
  const done = loan.paidCount === loan.installments;
  return (
    <div onClick={onSelect} className="glass cursor-pointer p-5 transition hover:bg-white/[0.07]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-white">{loan.name}</p>
          <p className="text-sm text-gray-400">
            {loan.installments}x de {formatBRL(loan.installmentCents)}
          </p>
        </div>
        <div className="flex gap-0.5" onClick={(event) => event.stopPropagation()}>
          <IconButton aria-label={`Editar ${loan.name}`} onClick={onEdit}>
            <Pencil size={15} />
          </IconButton>
          <IconButton aria-label={`Excluir ${loan.name}`} onClick={onDelete}>
            <Trash2 size={15} />
          </IconButton>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-sm text-gray-400">Saldo devedor</p>
        <p className="text-2xl font-bold text-white">{formatBRL(loan.remainingCents)}</p>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-accent-violet"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-2 flex justify-between text-sm text-gray-400">
        <span>
          {loan.paidCount}/{loan.installments} parcelas pagas
        </span>
        <span>Total {formatBRL(loan.totalCents)}</span>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-sm">
        <span className="text-gray-400">Valor contratado {formatBRL(loan.principalCents)}</span>
        {done ? (
          <Badge tone="ok">Quitado</Badge>
        ) : (
          loan.nextDueDate && (
            <Badge tone={loan.nextOverdue ? 'danger' : 'warn'}>
              {loan.nextOverdue ? 'Vencida ' : 'Próx. '}
              {formatDateBR(loan.nextDueDate)}
            </Badge>
          )
        )}
      </div>
    </div>
  );
}
