import type { EntryDTO } from './finance';

export type LoanKind = 'LOAN' | 'FINANCING';

export interface LoanDTO {
  id: string;
  kind: LoanKind;
  name: string;
  principalCents: number;
  interestRate: number | null;
  installments: number;
  installmentCents: number;
  firstDueDate: string;
  totalCents: number;
  paidCount: number;
  paidCents: number;
  remainingCents: number;
  nextDueDate: string | null;
  nextOverdue: boolean;
}

export interface LoanDetailDTO {
  loan: LoanDTO;
  installments: EntryDTO[];
}
