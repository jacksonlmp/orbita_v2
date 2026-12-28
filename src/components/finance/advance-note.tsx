import { advanceMessage } from '@/domain/finance/advance';
import { formatBRL } from '@/lib/money';
import type { EntryDTO } from '@/types/finance';

export function AdvanceNote({ entry }: { entry: EntryDTO }) {
  const message = advanceMessage(entry.originalAmountCents, entry.amountCents);
  if (!message) return null;
  return (
    <p className="mt-0.5 text-xs text-emerald-300">
      Valor marcado: {formatBRL(entry.originalAmountCents!)}. {message}
    </p>
  );
}
