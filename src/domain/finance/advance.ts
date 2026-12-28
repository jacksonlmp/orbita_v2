import { formatBRL } from '@/lib/money';

export function isAdvance(
  entry: { installmentTotal: number | null; monthKey: string; paid: boolean },
  currentMonth: string,
): boolean {
  return !entry.paid && entry.installmentTotal !== null && entry.monthKey > currentMonth;
}

export function advanceMessage(originalCents: number | null, paidCents: number): string | null {
  if (originalCents === null || originalCents === paidCents) return null;
  const difference = formatBRL(Math.abs(originalCents - paidCents));
  return paidCents < originalCents
    ? `Você teve um desconto de ${difference} ao antecipar esse boleto.`
    : `Você pagou ${difference} a mais ao antecipar esse boleto.`;
}
