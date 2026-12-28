import { prisma } from '@/lib/db';
import { badRequest } from '@/lib/errors';
import { monthKeyOf, parseISODate, todayISO, toISODate } from '@/lib/dates';
import { monthlyDates, splitCents } from '@/domain/car/taxes';
import { buildLoanSchedule } from '@/domain/finance/loans';
import type { InsuranceDTO } from '@/types/car-insurance';
import { toEntryDTO } from './finance';
import { ensureSystemCategories } from './system-categories';
import { getSelectedVehicleId, requireVehicleId } from './vehicles';

export interface InsuranceDetails {
  insurer: string;
  policyNumber: string | null;
  assistancePhone: string | null;
  startDate: string;
  endDate: string;
  premiumCents: number;
  deductibleCents: number | null;
  coverage: string | null;
}

const toData = ({ startDate, endDate, ...details }: InsuranceDetails) => ({
  ...details,
  startDate: parseISODate(startDate),
  endDate: parseISODate(endDate),
});

const describe = (insurer: string, vehicle: string) => `Seguro ${insurer} · ${vehicle}`;

export async function listInsurances(): Promise<InsuranceDTO[]> {
  const vehicleId = await getSelectedVehicleId();
  if (!vehicleId) return [];
  await ensureSystemCategories();
  const policies = await prisma.vehicleInsurance.findMany({
    where: { vehicleId },
    include: { entries: { include: { category: true }, orderBy: { installmentNumber: 'asc' } } },
    orderBy: { endDate: 'desc' },
  });
  const today = todayISO();
  return policies.map((policy) => ({
    id: policy.id,
    insurer: policy.insurer,
    policyNumber: policy.policyNumber,
    assistancePhone: policy.assistancePhone,
    startDate: toISODate(policy.startDate),
    endDate: toISODate(policy.endDate),
    premiumCents: policy.premiumCents,
    deductibleCents: policy.deductibleCents,
    coverage: policy.coverage,
    paidCents: policy.entries.filter((e) => e.paid).reduce((sum, e) => sum + e.amountCents, 0),
    expired: toISODate(policy.endDate) < today,
    installments: policy.entries.map((entry) => toEntryDTO(entry, today)),
  }));
}

export async function createInsurance(
  input: InsuranceDetails & { installments: number; paidInstallments: number; nextDueDate: string },
): Promise<string> {
  const { installments, paidInstallments, nextDueDate, ...details } = input;
  const vehicleId = await requireVehicleId();
  const vehicle = await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicleId } });
  const amounts = splitCents(details.premiumCents, installments);
  const schedule = buildLoanSchedule(nextDueDate, installments, paidInstallments);
  const policy = await prisma.vehicleInsurance.create({
    data: {
      ...toData(details),
      vehicleId,
      entries: {
        create: schedule.map((item, index) => ({
          type: 'EXPENSE',
          description: describe(details.insurer, vehicle.name),
          amountCents: amounts[index],
          dueDate: item.dueDate,
          monthKey: item.monthKey,
          installmentNumber: item.number,
          installmentTotal: installments,
          paid: item.number <= paidInstallments,
          paidAt: item.number <= paidInstallments ? item.dueDate : null,
        })),
      },
    },
  });
  return policy.id;
}

export async function updateInsurance(
  id: string,
  input: InsuranceDetails & { nextDueDate?: string },
): Promise<boolean> {
  const { nextDueDate, ...details } = input;
  const policy = await prisma.vehicleInsurance.findUnique({
    where: { id },
    include: { entries: { orderBy: { installmentNumber: 'asc' } }, vehicle: true },
  });
  if (!policy) return false;
  const pending = policy.entries.filter((entry) => !entry.paid);
  const paidCents = policy.entries.filter((e) => e.paid).reduce((sum, e) => sum + e.amountCents, 0);
  const repriced = details.premiumCents !== policy.premiumCents && pending.length > 0;
  if (repriced && details.premiumCents - paidCents < pending.length) {
    throw badRequest('O valor do seguro não pode ser menor do que o que já foi pago');
  }
  const amounts = repriced ? splitCents(details.premiumCents - paidCents, pending.length) : null;
  const moved = nextDueDate && pending[0] && toISODate(pending[0].dueDate) !== nextDueDate;
  const dates = moved ? monthlyDates(nextDueDate, pending.length) : null;
  const description = describe(details.insurer, policy.vehicle.name);

  await prisma.$transaction([
    prisma.vehicleInsurance.update({ where: { id }, data: toData(details) }),
    prisma.entry.updateMany({ where: { insuranceId: id }, data: { description } }),
    ...pending.map((entry, index) =>
      prisma.entry.update({
        where: { id: entry.id },
        data: {
          ...(amounts && { amountCents: amounts[index] }),
          ...(dates && { dueDate: parseISODate(dates[index]), monthKey: monthKeyOf(dates[index]) }),
        },
      }),
    ),
  ]);
  return true;
}

export async function deleteInsurance(id: string): Promise<boolean> {
  const result = await prisma.vehicleInsurance.deleteMany({ where: { id } });
  return result.count > 0;
}
