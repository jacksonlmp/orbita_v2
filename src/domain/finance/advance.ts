import { formatBRL } from '@/lib/money';

interface PayableEntry {
  installmentTotal: number | null;
  monthKey: string;
  paid: boolean;
  cardId: string | null;
  loanId: string | null;
}

export function isAdvance(entry: PayableEntry, currentMonth: string): boolean {
  return !entry.paid && entry.installmentTotal !== null && entry.monthKey > currentMonth;
}

export function needsPaidAmount(entry: PayableEntry, currentMonth: string): boolean {
  if (entry.paid) return false;
  return entry.cardId !== null || entry.loanId !== null || isAdvance(entry, currentMonth);
}

export function paidAmountMessage(
  originalCents: number | null,
  paidCents: number,
  isCardInvoice: boolean,
): string | null {
  if (originalCents === null || originalCents === paidCents) return null;
  const difference = formatBRL(Math.abs(originalCents - paidCents));
  const less = paidCents < originalCents;
  if (isCardInvoice) return `${difference} ${less ? 'a menos' : 'a mais'} que o valor da fatura.`;
  return less ? `Você teve um desconto de ${difference}.` : `Você pagou ${difference} a mais.`;
}
