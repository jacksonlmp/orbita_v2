import type { Entry, Loan } from '@prisma/client';
import { prisma } from '@/lib/db';
import { toISODate, todayISO } from '@/lib/dates';
import { buildLoanSchedule } from '@/domain/finance/loans';
import type { EntryDTO } from '@/types/finance';
import type { LoanDetailDTO, LoanDTO, LoanKind } from '@/types/loans';
import { toEntryDTO } from './finance';
import { getSelectedVehicleId, requireVehicleId } from './vehicles';

type LoanEntry = Pick<Entry, 'paid' | 'amountCents' | 'dueDate'>;

export function toLoanDTO(loan: Loan, entries: LoanEntry[], today = todayISO()): LoanDTO {
  const totalCents = entries.reduce((sum, entry) => sum + entry.amountCents, 0);
  const paid = entries.filter((entry) => entry.paid);
  const paidCents = paid.reduce((sum, entry) => sum + entry.amountCents, 0);
  const pending = entries
    .filter((entry) => !entry.paid)
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  const next = pending[0];
  return {
    id: loan.id,
    kind: loan.kind as LoanKind,
    name: loan.name,
    principalCents: loan.principalCents,
    interestRate: loan.interestRate,
    installments: loan.installments,
    installmentCents: loan.installmentCents,
    firstDueDate: toISODate(loan.firstDueDate),
    totalCents,
    paidCount: paid.length,
    paidCents,
    remainingCents: totalCents - paidCents,
    nextDueDate: next ? toISODate(next.dueDate) : null,
    nextOverdue: next ? toISODate(next.dueDate) < today : false,
  };
}

export async function listLoans(kind: LoanKind = 'LOAN'): Promise<LoanDTO[]> {
  const loans = await prisma.loan.findMany({
    where:
      kind === 'FINANCING' ? { kind, vehicleId: (await getSelectedVehicleId()) ?? '__none__' } : { kind },
    orderBy: { createdAt: 'asc' },
    include: { entries: { select: { paid: true, amountCents: true, dueDate: true } } },
  });
  return loans.map((loan) => toLoanDTO(loan, loan.entries));
}

export async function getLoanDetail(id: string): Promise<LoanDetailDTO | null> {
  const loan = await prisma.loan.findUnique({
    where: { id },
    include: {
      entries: {
        include: { category: true, loan: { select: { kind: true } } },
        orderBy: { installmentNumber: 'asc' },
      },
    },
  });
  if (!loan) return null;
  const today = todayISO();
  const installments: EntryDTO[] = loan.entries.map((entry) => toEntryDTO(entry, today));
  return { loan: toLoanDTO(loan, loan.entries, today), installments };
}

export async function createLoan(input: {
  kind: LoanKind;
  name: string;
  principalCents: number;
  interestRate: number | null;
  paidInstallments: number;
  installments: number;
  installmentCents: number;
  firstDueDate: string;
}): Promise<string> {
  const vehicleId = input.kind === 'FINANCING' ? await requireVehicleId() : null;
  const schedule = buildLoanSchedule(input.firstDueDate, input.installments, input.paidInstallments);
  const loan = await prisma.loan.create({
    data: {
      kind: input.kind,
      vehicleId,
      name: input.name,
      principalCents: input.principalCents,
      interestRate: input.interestRate,
      installments: input.installments,
      installmentCents: input.installmentCents,
      firstDueDate: schedule[0].dueDate,
      entries: {
        create: schedule.map((item) => ({
          type: 'EXPENSE',
          description: input.name,
          amountCents: input.installmentCents,
          dueDate: item.dueDate,
          monthKey: item.monthKey,
          installmentNumber: item.number,
          installmentTotal: input.installments,
          paid: item.number <= input.paidInstallments,
          paidAt: item.number <= input.paidInstallments ? item.dueDate : null,
        })),
      },
    },
  });
  return loan.id;
}

export async function updateLoan(
  id: string,
  input: { name: string; principalCents: number; interestRate: number | null; installmentCents: number },
): Promise<boolean> {
  const existing = await prisma.loan.findUnique({ where: { id } });
  if (!existing) return false;
  await prisma.$transaction([
    prisma.loan.update({ where: { id }, data: input }),
    prisma.entry.updateMany({
      where: { loanId: id },
      data: { description: input.name },
    }),
    prisma.entry.updateMany({
      where: { loanId: id, paid: false },
      data: { amountCents: input.installmentCents },
    }),
  ]);
  return true;
}
