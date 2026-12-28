'use client';

import { Check, RotateCcw } from 'lucide-react';
import { AdvanceNote } from '@/components/finance/advance-note';
import { useTogglePaid } from '@/components/finance/pay-dialog';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useLoan } from '@/hooks/loans';
import { formatDateBR } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { LoanDTO } from '@/types/loans';

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="mt-0.5 text-base font-semibold text-white">{value}</p>
    </div>
  );
}

export function LoanDetails({ loan, onClose }: { loan: LoanDTO | null; onClose: () => void }) {
  const { data } = useLoan(loan?.id ?? null);
  const current = data?.loan ?? loan;
  const { toggle: togglePaid, dialog: payDialog } = useTogglePaid((entry) =>
    entry.paid ? 'Parcela marcada como pendente' : 'Parcela marcada como paga',
  );

  return (
    <>
      <Modal open={loan !== null} onClose={onClose} title={current ? current.name : 'Empréstimo'} size="xl">
        {current && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Info label="Valor contratado" value={formatBRL(current.principalCents)} />
              <Info
                label="Parcelas"
                value={`${current.installments}x de ${formatBRL(current.installmentCents)}`}
              />
              <Info
                label="Juros ao mês"
                value={
                  current.interestRate != null ? `${String(current.interestRate).replace('.', ',')}%` : '—'
                }
              />
              <Info label="Total das parcelas" value={formatBRL(current.totalCents)} />
              <Info
                label="Já pago"
                value={`${formatBRL(current.paidCents)} (${current.paidCount}/${current.installments})`}
              />
              <Info label="Saldo devedor" value={formatBRL(current.remainingCents)} />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="text-xs text-gray-500">
                    <th className="pb-2 font-medium">Parcela</th>
                    <th className="pb-2 font-medium">Vencimento</th>
                    <th className="pb-2 text-right font-medium">Valor</th>
                    <th className="pb-2 pl-4 font-medium">Status</th>
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {data?.installments.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2.5 text-gray-100">
                        {entry.installmentNumber}/{entry.installmentTotal}
                      </td>
                      <td className="py-2.5 text-gray-300">{formatDateBR(entry.dueDate)}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums text-gray-100">
                        {formatBRL(entry.amountCents)}
                        <AdvanceNote entry={entry} />
                      </td>
                      <td className="py-2.5 pl-4">
                        {entry.paid ? (
                          <Badge tone="ok">Paga</Badge>
                        ) : entry.overdue ? (
                          <Badge tone="danger">Vencida</Badge>
                        ) : (
                          <Badge tone="warn">Pendente</Badge>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <IconButton
                          aria-label={entry.paid ? 'Marcar como pendente' : 'Marcar como paga'}
                          title={entry.paid ? 'Marcar como pendente' : 'Marcar como paga'}
                          onClick={() => togglePaid(entry)}
                        >
                          {entry.paid ? <RotateCcw size={15} /> : <Check size={15} />}
                        </IconButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
      {payDialog}
    </>
  );
}
