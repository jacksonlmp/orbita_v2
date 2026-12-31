import { paidAmountMessage } from '@/domain/finance/advance';
import { formatBRL } from '@/lib/money';
import type { EntryDTO } from '@/types/finance';

export function AdvanceNote({ entry }: { entry: EntryDTO }) {
  const message = paidAmountMessage(entry.originalAmountCents, entry.amountCents, entry.cardId !== null);
  if (!message) return null;
  return (
    <p className="mt-1 text-xs text-emerald-300">
      {entry.cardId ? 'Valor da fatura' : 'Valor marcado'}: {formatBRL(entry.originalAmountCents!)}. {message}
    </p>
  );
}
