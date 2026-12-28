import type { EntryDTO } from './finance';

export interface InsuranceDTO {
  id: string;
  insurer: string;
  policyNumber: string | null;
  assistancePhone: string | null;
  startDate: string;
  endDate: string;
  premiumCents: number;
  deductibleCents: number | null;
  coverage: string | null;
  paidCents: number;
  expired: boolean;
  installments: EntryDTO[];
}
