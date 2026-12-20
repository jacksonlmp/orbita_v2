import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { formatDayMonth, todayISO } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { EntryDTO } from '@/types/finance';

function dueBadge(entry: EntryDTO) {
  if (entry.overdue) return <Badge tone="danger">Vencida</Badge>;
  if (entry.dueDate === todayISO()) return <Badge tone="warn">Hoje</Badge>;
  return <Badge tone="info">{formatDayMonth(entry.dueDate)}</Badge>;
}

export function UpcomingList({ entries }: { entries: EntryDTO[] | undefined }) {
  return (
    <GlassCard className="flex flex-col p-5">
      <CardHeader
        title="Próximos vencimentos"
        action={
          <Link href="/financeiro" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white">
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      <ul className="flex-1 space-y-3">
        {entries?.length === 0 && (
          <li className="py-8 text-center text-sm text-gray-500">Nenhuma conta pendente.</li>
        )}
        {entries?.map((entry) => (
          <li key={entry.id} className="flex items-center gap-3">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: entry.category?.color ?? '#64748B' }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-100">{entry.description}</p>
              <p className="truncate text-xs text-gray-500">
                {entry.category?.name ?? 'Sem categoria'} · {formatBRL(entry.amountCents)}
              </p>
            </div>
            {dueBadge(entry)}
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}
