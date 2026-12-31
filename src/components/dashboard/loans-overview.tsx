import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { formatDayMonth } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { LoanDTO } from '@/types/loans';

export function LoansOverview({ loans }: { loans: LoanDTO[] | undefined }) {
  const totalRemaining = (loans ?? []).reduce((sum, loan) => sum + loan.remainingCents, 0);

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="Empréstimos"
        subtitle={
          loans && loans.length > 0
            ? `Saldo devedor total ${formatBRL(totalRemaining)}`
            : 'Dívidas parceladas'
        }
        action={
          <Link
            href="/financeiro/emprestimo"
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
          >
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      {loans?.length === 0 && (
        <p className="py-6 text-center text-sm text-gray-400">Nenhum empréstimo cadastrado.</p>
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(22rem,100%),1fr))] gap-x-8 gap-y-4">
        {loans?.map((loan) => {
          const pct = Math.round((loan.paidCount / loan.installments) * 100);
          const done = loan.paidCount === loan.installments;
          return (
            <li key={loan.id}>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div className="min-w-[9rem] flex-1">
                  <p className="truncate font-medium text-gray-100">{loan.name}</p>
                  <p className="text-xs text-gray-400">
                    {done
                      ? 'Quitado'
                      : `${loan.installments - loan.paidCount} parcelas restantes de ${formatBRL(loan.installmentCents)}`}
                  </p>
                </div>
                <div className="ml-auto text-right">
                  <p className="font-semibold tabular-nums text-white">{formatBRL(loan.remainingCents)}</p>
                  {done ? (
                    <Badge tone="ok">Quitado</Badge>
                  ) : (
                    loan.nextDueDate && (
                      <Badge tone={loan.nextOverdue ? 'danger' : 'warn'}>
                        {loan.nextOverdue ? 'Vencida ' : 'Próx. '}
                        {formatDayMonth(loan.nextDueDate)}
                      </Badge>
                    )
                  )}
                </div>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-xs text-gray-400">
                  {loan.paidCount}/{loan.installments} pagas
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </GlassCard>
  );
}
