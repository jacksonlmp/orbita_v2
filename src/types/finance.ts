export type EntryType = 'INCOME' | 'EXPENSE';

export interface CategoryDTO {
  id: string;
  name: string;
  color: string;
  system: boolean;
}

export interface EntryDTO {
  id: string;
  type: EntryType;
  description: string;
  amountCents: number;
  originalAmountCents: number | null;
  dueDate: string;
  monthKey: string;
  paid: boolean;
  paidAt: string | null;
  category: CategoryDTO | null;
  recurringId: string | null;
  cardId: string | null;
  loanId: string | null;
  loanKind: 'LOAN' | 'FINANCING' | null;
  vehicleTaxId: string | null;
  insuranceId: string | null;
  reserveId: string | null;
  installmentGroupId: string | null;
  installmentNumber: number | null;
  installmentTotal: number | null;
  overdue: boolean;
}

export interface RecurringDTO {
  id: string;
  type: EntryType;
  description: string;
  amountCents: number;
  dayOfMonth: number;
  startMonth: string;
  endMonth: string | null;
  active: boolean;
  category: CategoryDTO | null;
}

export interface SummaryDTO {
  month: string;
  incomeCents: number;
  expenseCents: number;
  paidExpenseCents: number;
  pendingExpenseCents: number;
  pendingCount: number;
  overdueCount: number;
  resultCents: number;
  balanceCents: number;
  balanceChangePct: number | null;
  openingBalanceCents: number;
}

export interface FlowPointDTO {
  month: string;
  expenseCents: number;
  incomeCents: number;
  paidExpenseCents: number;
  entryCount: number;
}

export interface ReportCategoryDTO {
  id: string | null;
  name: string;
  color: string;
  amountCents: number;
  previousCents: number;
}

export interface InsightDTO {
  id: string;
  tone: 'good' | 'warn' | 'info';
  title: string;
  message: string;
}

export interface ReportDTO {
  month: string;
  incomeCents: number;
  spentCents: number;
  previousSpentCents: number;
  changePct: number | null;
  paidCents: number;
  pendingCents: number;
  overdueCount: number;
  installmentCents: number;
  recurringCents: number;
  savedCents: number;
  categories: ReportCategoryDTO[];
  topExpenses: EntryDTO[];
  trend: { month: string; spentCents: number }[];
  partialInvoices: { id: string; name: string; invoiceCents: number; paidCents: number }[];
  insights: InsightDTO[];
}

export interface ModuleDTO {
  key: string;
  name: string;
  description: string;
  icon: string;
  href: string;
  children: { key: string; name: string; icon: string; href: string; fixed: boolean; enabled: boolean }[];
  implemented: boolean;
  enabled: boolean;
}

export type MovementKind = 'DEPOSIT' | 'WITHDRAW';

export interface ReserveMovementDTO {
  id: string;
  kind: MovementKind;
  amountCents: number;
  date: string;
}

export interface ReserveDTO {
  id: string;
  name: string;
  bank: string;
  color: string;
  initialCents: number;
  balanceCents: number;
  category: CategoryDTO | null;
  movements: ReserveMovementDTO[];
}
