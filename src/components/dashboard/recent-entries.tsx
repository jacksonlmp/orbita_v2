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
    return <span className="text-xs text-gray-500">—</span>;
  const pct = (entry.installmentNumber / entry.installmentTotal) * 100;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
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
    <GlassCard className="p-4">
      <CardHeader
        title="Lançamentos do mês"
        action={
          <Link href="/financeiro" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white">
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs text-gray-400">
              <th className="pb-2 font-medium">Lançamento</th>
              <th className="pb-2 font-medium [@container(max-width:24rem)]:hidden">Status</th>
              <th className="pb-2 font-medium [@container(max-width:34rem)]:hidden">Parcelas</th>
              <th className="pb-2 text-right font-medium">Valor</th>
              <th className="pb-2 pl-4 text-right font-medium [@container(max-width:24rem)]:hidden">Venc.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows?.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-gray-400">
                  Nenhum lançamento neste mês.
                </td>
              </tr>
            )}
            {rows?.map((entry) => (
              <tr key={entry.id}>
                <td className="py-3 font-medium text-gray-100">
                  {entry.description}
                  <span className="mt-1 hidden items-center gap-2 text-xs font-normal text-gray-400 [@container(max-width:24rem)]:flex">
                    <Status entry={entry} />
                    {formatDayMonth(entry.dueDate)}
                  </span>
                </td>
                <td className="py-3 [@container(max-width:24rem)]:hidden">
                  <Status entry={entry} />
                </td>
                <td className="py-3 [@container(max-width:34rem)]:hidden">
                  <Progress entry={entry} />
                </td>
                <td className="whitespace-nowrap py-3 pl-2 text-right font-semibold tabular-nums text-gray-100">
                  {entry.type === 'INCOME' ? '+ ' : ''}
                  {formatBRL(entry.amountCents)}
                </td>
                <td className="py-3 pl-4 text-right text-gray-400 [@container(max-width:24rem)]:hidden">
                  {formatDayMonth(entry.dueDate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}
