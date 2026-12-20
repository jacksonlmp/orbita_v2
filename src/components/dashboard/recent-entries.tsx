import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { formatDayMonth } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { EntryDTO } from '@/types/finance';

function Status({ entry }: { entry: EntryDTO }) {
  if (entry.type === 'INCOME')
    return <Badge tone={entry.paid ? 'ok' : 'info'}>{entry.paid ? 'Recebido' : 'A receber'}</Badge>;
  if (entry.paid) return <Badge tone="ok">Pago</Badge>;
  if (entry.overdue) return <Badge tone="danger">Vencida</Badge>;
  return <Badge tone="warn">Pendente</Badge>;
}

function Progress({ entry }: { entry: EntryDTO }) {
  if (!entry.installmentTotal || !entry.installmentNumber)
    return <span className="text-xs text-gray-600">—</span>;
  const pct = (entry.installmentNumber / entry.installmentTotal) * 100;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-accent-violet"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-gray-400">
        {entry.installmentNumber}/{entry.installmentTotal}
      </span>
    </div>
  );
}

export function RecentEntries({ entries }: { entries: EntryDTO[] | undefined }) {
  const rows = entries?.slice(0, 6);
  return (
    <GlassCard className="p-5">
      <CardHeader
        title="Lançamentos do mês"
        action={
          <Link href="/financeiro" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white">
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className="text-xs text-gray-500">
              <th className="pb-2 font-medium">Lançamento</th>
              <th className="pb-2 font-medium">Status</th>
              <th className="pb-2 font-medium">Parcelas</th>
              <th className="pb-2 text-right font-medium">Valor</th>
              <th className="pb-2 pl-4 text-right font-medium">Venc.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows?.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-gray-500">
                  Nenhum lançamento neste mês.
                </td>
              </tr>
            )}
            {rows?.map((entry) => (
              <tr key={entry.id}>
                <td className="py-3 font-medium text-gray-100">{entry.description}</td>
                <td className="py-3">
                  <Status entry={entry} />
                </td>
                <td className="py-3">
                  <Progress entry={entry} />
                </td>
                <td className="py-3 text-right font-semibold tabular-nums text-gray-100">
                  {entry.type === 'INCOME' ? '+ ' : ''}
                  {formatBRL(entry.amountCents)}
                </td>
                <td className="py-3 pl-4 text-right text-gray-400">{formatDayMonth(entry.dueDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}
