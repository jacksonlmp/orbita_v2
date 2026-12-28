import type { Vehicle } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest } from '@/lib/http';
import type { VehicleDTO, VehiclesDTO } from '@/types/car';
import { currentUserId } from './context';

const SELECTED_KEY = 'selectedVehicleId';

export type VehicleInput = Omit<VehicleDTO, 'id'>;

export const toVehicleDTO = (vehicle: Vehicle): VehicleDTO => ({
  id: vehicle.id,
  name: vehicle.name,
  brand: vehicle.brand,
  model: vehicle.model,
  year: vehicle.year,
  plate: vehicle.plate,
  currentKm: vehicle.currentKm,
});

async function adoptOrphans(firstId: string) {
  const data = { vehicleId: firstId };
  await Promise.all([
    prisma.maintenance.updateMany({ where: { vehicleId: null }, data }),
    prisma.fuelEntry.updateMany({ where: { vehicleId: null }, data }),
    prisma.loan.updateMany({ where: { vehicleId: null, kind: 'FINANCING' }, data }),
  ]);
}

export async function getSelectedVehicleId(): Promise<string | null> {
  const vehicles = await prisma.vehicle.findMany({ orderBy: { createdAt: 'asc' }, select: { id: true } });
  if (vehicles.length === 0) return null;
  const stored = await prisma.setting.findUnique({
    where: { userId_key: { userId: currentUserId(), key: SELECTED_KEY } },
  });
  const selected = vehicles.find((vehicle) => vehicle.id === stored?.value) ?? vehicles[0];
  return selected.id;
}

export async function requireVehicleId(): Promise<string> {
  const id = await getSelectedVehicleId();
  if (!id) throw badRequest('Cadastre um veículo primeiro');
  return id;
}

export async function listVehicles(): Promise<VehiclesDTO> {
  const selectedId = await getSelectedVehicleId();
  const vehicles = await prisma.vehicle.findMany({ orderBy: { createdAt: 'asc' } });
  return { vehicles: vehicles.map(toVehicleDTO), selectedId };
}

export async function selectVehicle(id: string): Promise<boolean> {
  const vehicle = await prisma.vehicle.findUnique({ where: { id } });
  if (!vehicle) return false;
  await prisma.setting.upsert({
    where: { userId_key: { userId: currentUserId(), key: SELECTED_KEY } },
    update: { value: id },
    create: { key: SELECTED_KEY, value: id },
  });
  return true;
}

export async function createVehicle(input: VehicleInput): Promise<VehicleDTO> {
  const isFirst = (await prisma.vehicle.count()) === 0;
  const vehicle = await prisma.vehicle.create({ data: input });
  if (isFirst) await adoptOrphans(vehicle.id);
  await selectVehicle(vehicle.id);
  return toVehicleDTO(vehicle);
}

export async function updateVehicle(id: string, input: VehicleInput): Promise<VehicleDTO | null> {
  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) return null;
  return toVehicleDTO(await prisma.vehicle.update({ where: { id }, data: input }));
}

export async function deleteVehicle(id: string): Promise<boolean> {
  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) return false;
  await prisma.vehicle.delete({ where: { id } });
  return true;
}
