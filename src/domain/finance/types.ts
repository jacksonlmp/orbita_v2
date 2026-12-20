export type EntryType = 'INCOME' | 'EXPENSE';

export interface EntryLike {
  type: string;
  amountCents: number;
  paid: boolean;
  dueDate: Date | string;
  monthKey: string;
}
