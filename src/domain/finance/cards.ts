import { addMonths, monthKeyOf } from '@/lib/dates';
import { splitInstallments } from './installments';

export function invoiceMonthFor(purchaseDate: string, closingDay: number, dueDay: number): string {
  const month = monthKeyOf(purchaseDate);
  const day = Number(purchaseDate.slice(8, 10));
  const closingMonth = day <= closingDay ? month : addMonths(month, 1);
  return dueDay > closingDay ? closingMonth : addMonths(closingMonth, 1);
}

export interface CardInstallmentInput {
  totalCents: number;
  count: number;
  purchaseDate: string;
  closingDay: number;
  dueDay: number;
}

export interface CardInstallmentItem {
  number: number;
  amountCents: number;
  invoiceMonth: string;
}

export function buildCardInstallments(input: CardInstallmentInput): CardInstallmentItem[] {
  const first = invoiceMonthFor(input.purchaseDate, input.closingDay, input.dueDay);
  return splitInstallments(input.totalCents, input.count).map((amountCents, index) => ({
    number: index + 1,
    amountCents,
    invoiceMonth: addMonths(first, index),
  }));
}
