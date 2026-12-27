import type { EntryDTO } from './finance';

export type VehicleTaxKind = 'IPVA' | 'LICENSING' | 'FIRE';

export interface VehicleTaxDTO {
  id: string;
  kind: VehicleTaxKind;
  year: number;
  totalCents: number;
  paidCents: number;
  installments: EntryDTO[];
}
