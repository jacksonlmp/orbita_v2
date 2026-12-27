import { prisma } from '@/lib/db';
import { HttpError } from '@/lib/errors';
import { monthKeyOf, parseISODate, todayISO } from '@/lib/dates';
import { splitCents } from '@/domain/car/taxes';
import type { VehicleTaxDTO, VehicleTaxKind } from '@/types/car-taxes';
import { toEntryDTO } from './finance';
import { getSelectedVehicleId, requireVehicleId } from './vehicles';

const LABELS: Record<VehicleTaxKind, string> = {
  IPVA: 'IPVA',
  LICENSING: 'Licenciamento',
  FIRE: 'Taxa de bombeiros',
};

export async function listVehicleTaxes(): Promise<VehicleTaxDTO[]> {
  const vehicleId = await getSelectedVehicleId();
  if (!vehicleId) return [];
  const taxes = await prisma.vehicleTax.findMany({
    where: { vehicleId },
    include: { entries: { include: { category: true }, orderBy: { installmentNumber: 'asc' } } },
  });
  const today = todayISO();
  const order = Object.keys(LABELS);
  taxes.sort((a, b) => b.year - a.year || order.indexOf(a.kind) - order.indexOf(b.kind));
  return taxes.map((tax) => ({
    id: tax.id,
    kind: tax.kind as VehicleTaxKind,
    year: tax.year,
    totalCents: tax.totalCents,
    paidCents: tax.entries.filter((e) => e.paid).reduce((sum, e) => sum + e.amountCents, 0),
    installments: tax.entries.map((entry) => toEntryDTO(entry, today)),
  }));
}

export async function createVehicleTaxes(input: {
  year: number;
  charges: { kind: VehicleTaxKind; totalCents: number; dates: string[] }[];
}): Promise<number> {
  const vehicleId = await requireVehicleId();
  const vehicle = await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicleId } });
  const existing = await prisma.vehicleTax.findMany({
    where: { vehicleId, year: input.year, kind: { in: input.charges.map((charge) => charge.kind) } },
  });
  if (existing.length > 0) {
    const names = existing.map((tax) => LABELS[tax.kind as VehicleTaxKind]).join(', ');
    throw new HttpError(
      409,
      `${names} ${input.year} já está cadastrado`,
      `${vehicle.name} só pode ter um lançamento de cada tipo por ano.`,
      'Exclua o lançamento atual ou informe outro ano.',
    );
  }
  await prisma.$transaction(
    input.charges.map((charge) => {
      const amounts = splitCents(charge.totalCents, charge.dates.length);
      const dates = [...charge.dates].sort();
      return prisma.vehicleTax.create({
        data: {
          vehicleId,
          kind: charge.kind,
          year: input.year,
          totalCents: charge.totalCents,
          entries: {
            create: dates.map((date, index) => ({
              type: 'EXPENSE',
              description: `${LABELS[charge.kind]} ${input.year} · ${vehicle.name}`,
              amountCents: amounts[index],
              dueDate: parseISODate(date),
              monthKey: monthKeyOf(date),
              installmentNumber: index + 1,
              installmentTotal: dates.length,
            })),
          },
        },
      });
    }),
  );
  return input.charges.length;
}

export async function updateVehicleTax(
  id: string,
  input: { year: number; totalCents: number; dates: string[] },
): Promise<boolean> {
  const tax = await prisma.vehicleTax.findUnique({
    where: { id },
    include: { entries: true, vehicle: true },
  });
  if (!tax) return false;
  const label = LABELS[tax.kind as VehicleTaxKind];
  const duplicate = await prisma.vehicleTax.findFirst({
    where: { vehicleId: tax.vehicleId, kind: tax.kind, year: input.year, id: { not: id } },
  });
  if (duplicate) {
    throw new HttpError(
      409,
      `${label} ${input.year} já está cadastrado`,
      `${tax.vehicle.name} só pode ter um lançamento de cada tipo por ano.`,
      'Informe outro ano.',
    );
  }
  const count = input.dates.length;
  const removed = tax.entries.filter((entry) => (entry.installmentNumber ?? 0) > count);
  if (removed.some((entry) => entry.paid)) {
    throw new HttpError(
      400,
      'Não é possível reduzir as parcelas',
      'Uma das parcelas que seriam removidas já está paga.',
      'Marque essa parcela como pendente ou mantenha a quantidade.',
    );
  }
  const amounts = splitCents(input.totalCents, count);
  const dates = [...input.dates].sort();

  await prisma.$transaction([
    prisma.entry.deleteMany({ where: { vehicleTaxId: id, installmentNumber: { gt: count } } }),
    prisma.vehicleTax.update({ where: { id }, data: { year: input.year, totalCents: input.totalCents } }),
    ...dates.map((date, index) => {
      const data = {
        description: `${label} ${input.year} · ${tax.vehicle.name}`,
        amountCents: amounts[index],
        dueDate: parseISODate(date),
        monthKey: monthKeyOf(date),
        installmentTotal: count,
      };
      return prisma.entry.upsert({
        where: { vehicleTaxId_installmentNumber: { vehicleTaxId: id, installmentNumber: index + 1 } },
        update: data,
        create: { ...data, type: 'EXPENSE', vehicleTaxId: id, installmentNumber: index + 1 },
      });
    }),
  ]);
  return true;
}

export async function deleteVehicleTax(id: string): Promise<boolean> {
  const result = await prisma.vehicleTax.deleteMany({ where: { id } });
  return result.count > 0;
}
