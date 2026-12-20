import type { EntryDTO } from './finance';

export type CardBrand = 'VISA' | 'MASTERCARD' | 'ELO' | 'AMEX' | 'HIPERCARD' | 'OTHER';

export interface CardDTO {
  id: string;
  name: string;
  brand: CardBrand;
  last4: string | null;
  limitCents: number;
  closingDay: number;
  dueDay: number;
  color: string;
  usedCents: number;
  availableCents: number;
}

export interface CardPurchaseDTO {
  id: string;
  description: string;
  amountCents: number;
  purchaseDate: string;
  invoiceMonth: string;
  installmentGroupId: string | null;
  installmentNumber: number | null;
  installmentTotal: number | null;
}

export interface InvoiceDTO {
  month: string;
  dueDate: string;
  totalCents: number;
  entry: EntryDTO | null;
  purchases: CardPurchaseDTO[];
}

export interface ValeCategoryDTO {
  id: string;
  name: string;
  color: string;
}

export interface ValeExpenseDTO {
  id: string;
  description: string;
  amountCents: number;
  date: string;
  monthKey: string;
  category: ValeCategoryDTO;
}

export interface ValeCreditDTO {
  id: string;
  amountCents: number;
  date: string;
  monthKey: string;
}

export interface ValeSummaryDTO {
  month: string;
  monthlyCents: number;
  receivedCents: number;
  credits: ValeCreditDTO[];
  spentCents: number;
  remainingCents: number;
  byCategory: { category: ValeCategoryDTO; spentCents: number }[];
  expenses: ValeExpenseDTO[];
}
