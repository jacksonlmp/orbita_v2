import type { FuelEntry, Maintenance } from '@prisma/client';
import { prisma } from '@/lib/db';
import { currentMonthKey, monthKeyOf, monthRange, parseISODate, toISODate } from '@/lib/dates';
import { averageConsumption, averagePricePerLiterCents } from '@/domain/car/fuel';
import type {
  CarOverviewDTO,
  FuelEntryDTO,
  FuelFlowPointDTO,
  FuelMonthDTO,
  MaintenanceDTO,
} from '@/types/car';
import { listLoans } from './loans';
import { getSelectedVehicleId, requireVehicleId, toVehicleDTO } from './vehicles';

export const toMaintenanceDTO = (item: Maintenance): MaintenanceDTO => ({
  id: item.id,
  title: item.title,
  description: item.description,
  amountCents: item.amountCents,
  date: toISODate(item.date),
  km: item.km,
});

export const toFuelDTO = (item: FuelEntry): FuelEntryDTO => ({
  id: item.id,
  amountCents: item.amountCents,
  date: toISODate(item.date),
  monthKey: item.monthKey,
  liters: item.liters,
  km: item.km,
});

async function bumpKm(vehicleId: string, km: number | null | undefined) {
  if (!km) return;
  await prisma.vehicle.updateMany({
    where: { id: vehicleId, currentKm: { lt: km } },
    data: { currentKm: km },
  });
}

async function selectedVehicle() {
  const id = await getSelectedVehicleId();
  return id ? prisma.vehicle.findUnique({ where: { id } }) : null;
}

export async function getVehicle() {
  const vehicle = await selectedVehicle();
  return vehicle ? toVehicleDTO(vehicle) : null;
}

export async function listMaintenance(): Promise<MaintenanceDTO[]> {
  const vehicleId = await getSelectedVehicleId();
  if (!vehicleId) return [];
  const items = await prisma.maintenance.findMany({ where: { vehicleId }, orderBy: { date: 'desc' } });
  return items.map(toMaintenanceDTO);
}

type MaintenanceInput = {
  title: string;
  description: string | null;
  amountCents: number;
  date: string;
  km: number | null;
};

export async function createMaintenance(input: MaintenanceInput): Promise<MaintenanceDTO> {
  const vehicleId = await requireVehicleId();
  const item = await prisma.maintenance.create({
    data: { ...input, vehicleId, date: parseISODate(input.date) },
  });
  await bumpKm(vehicleId, input.km);
  return toMaintenanceDTO(item);
}

export async function updateMaintenance(id: string, input: MaintenanceInput): Promise<MaintenanceDTO | null> {
  const existing = await prisma.maintenance.findUnique({ where: { id } });
  if (!existing) return null;
  const item = await prisma.maintenance.update({
    where: { id },
    data: { ...input, date: parseISODate(input.date) },
  });
  if (item.vehicleId) await bumpKm(item.vehicleId, input.km);
  return toMaintenanceDTO(item);
}

export async function deleteMaintenance(id: string): Promise<boolean> {
  const existing = await prisma.maintenance.findUnique({ where: { id } });
  if (!existing) return false;
  await prisma.maintenance.delete({ where: { id } });
  return true;
}

export async function getFuelMonth(monthKey: string): Promise<FuelMonthDTO> {
  const vehicleId = await getSelectedVehicleId();
  const items = vehicleId
    ? await prisma.fuelEntry.findMany({ where: { monthKey, vehicleId }, orderBy: { date: 'desc' } })
    : [];
  return {
    entries: items.map(toFuelDTO),
    totalCents: items.reduce((sum, item) => sum + item.amountCents, 0),
    liters: items.reduce((sum, item) => sum + (item.liters ?? 0), 0),
  };
}

export async function getFuelFlow(from: string, to: string): Promise<FuelFlowPointDTO[]> {
  const vehicleId = await getSelectedVehicleId();
  const items = await prisma.fuelEntry.findMany({
    where: { monthKey: { gte: from, lte: to }, vehicleId: vehicleId ?? '__none__' },
    select: { monthKey: true, amountCents: true, liters: true },
  });
  return monthRange(from, to).map((month) => {
    const monthItems = items.filter((item) => item.monthKey === month);
    return {
      month,
      totalCents: monthItems.reduce((sum, item) => sum + item.amountCents, 0),
      liters: monthItems.reduce((sum, item) => sum + (item.liters ?? 0), 0),
      count: monthItems.length,
    };
  });
}

type FuelInput = { amountCents: number; date: string; liters: number | null; km: number | null };

export async function createFuel(input: FuelInput): Promise<FuelEntryDTO> {
  const vehicleId = await requireVehicleId();
  const date = parseISODate(input.date);
  const item = await prisma.fuelEntry.create({
    data: { ...input, vehicleId, date, monthKey: monthKeyOf(date) },
  });
  await bumpKm(vehicleId, input.km);
  return toFuelDTO(item);
}

export async function updateFuel(id: string, input: FuelInput): Promise<FuelEntryDTO | null> {
  const existing = await prisma.fuelEntry.findUnique({ where: { id } });
  if (!existing) return null;
  const date = parseISODate(input.date);
  const item = await prisma.fuelEntry.update({
    where: { id },
    data: { ...input, date, monthKey: monthKeyOf(date) },
  });
  if (item.vehicleId) await bumpKm(item.vehicleId, input.km);
  return toFuelDTO(item);
}

export async function deleteFuel(id: string): Promise<boolean> {
  const existing = await prisma.fuelEntry.findUnique({ where: { id } });
  if (!existing) return false;
  await prisma.fuelEntry.delete({ where: { id } });
  return true;
}

export async function getCarOverview(): Promise<CarOverviewDTO> {
  const month = currentMonthKey();
  const year = month.slice(0, 4);
  const vehicleId = await getSelectedVehicleId();
  const scope = { vehicleId: vehicleId ?? '__none__' };
  const [vehicle, fuelMonth, allFuel, maintenance, financings] = await Promise.all([
    getVehicle(),
    getFuelMonth(month),
    prisma.fuelEntry.findMany({ where: scope, select: { km: true, liters: true, amountCents: true } }),
    prisma.maintenance.findMany({ where: scope, orderBy: { date: 'desc' } }),
    listLoans('FINANCING'),
  ]);
  const maintenanceYear = maintenance.filter((item) => toISODate(item.date).startsWith(year));
  const active = financings.find((loan) => loan.paidCount < loan.installments) ?? financings[0] ?? null;
  return {
    vehicle,
    fuelMonthCents: fuelMonth.totalCents,
    fuelMonthLiters: fuelMonth.liters,
    fuelMonthCount: fuelMonth.entries.length,
    kmPerLiter: averageConsumption(allFuel),
    pricePerLiterCents: averagePricePerLiterCents(allFuel),
    maintenanceYearCents: maintenanceYear.reduce((sum, item) => sum + item.amountCents, 0),
    maintenanceCount: maintenance.length,
    lastMaintenance: maintenance[0] ? toMaintenanceDTO(maintenance[0]) : null,
    financing: active,
  };
}
