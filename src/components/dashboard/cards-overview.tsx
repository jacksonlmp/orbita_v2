import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { formatDayMonth } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { CardDTO } from '@/types/cards';
import type { EntryDTO } from '@/types/finance';

export function CardsOverview({
  cards,
  entries,
}: {
  cards: CardDTO[] | undefined;
  entries: EntryDTO[] | undefined;
}) {
  const invoiceByCard = new Map(
    (entries ?? []).filter((entry) => entry.cardId).map((entry) => [entry.cardId, entry]),
  );

  return (
    <GlassCard className="p-5">
      <CardHeader
        title="Cartões"
        subtitle="Faturas do mês"
        action={
          <Link
            href="/financeiro/cartoes"
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
          >
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      <ul className="space-y-4">
        {cards?.length === 0 && (
          <li className="py-6 text-center text-sm text-gray-500">Nenhum cartão cadastrado.</li>
        )}
        {cards?.map((card) => {
          const invoice = invoiceByCard.get(card.id);
          const pct = Math.min(100, Math.round((card.usedCents / card.limitCents) * 100));
          return (
            <li key={card.id}>
              <div className="flex items-center gap-3">
                <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: card.color }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-gray-100">{card.name}</p>
                  <p className="text-xs text-gray-500">
                    {invoice ? `Vence ${formatDayMonth(invoice.dueDate)}` : `Vence dia ${card.dueDay}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums text-white">
                    {formatBRL(invoice?.amountCents ?? 0)}
                  </p>
                  {invoice && (
                    <Badge tone={invoice.paid ? 'ok' : invoice.overdue ? 'danger' : 'warn'}>
                      {invoice.paid ? 'Paga' : invoice.overdue ? 'Vencida' : 'Em aberto'}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-accent to-accent-violet"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400">Limite {formatBRL(card.availableCents)} livre</span>
              </div>
            </li>
          );
        })}
      </ul>
    </GlassCard>
  );
}
