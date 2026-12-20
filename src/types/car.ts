import type { LoanDTO } from './loans';

export interface VehicleDTO {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number | null;
  plate: string | null;
  currentKm: number;
}

export interface VehiclesDTO {
  vehicles: VehicleDTO[];
  selectedId: string | null;
}

export interface MaintenanceDTO {
  id: string;
  title: string;
  description: string | null;
  amountCents: number;
  date: string;
  km: number | null;
}

export interface FuelEntryDTO {
  id: string;
  amountCents: number;
  date: string;
  monthKey: string;
  liters: number | null;
  km: number | null;
}

export interface FuelFlowPointDTO {
  month: string;
  totalCents: number;
  liters: number;
  count: number;
}

export interface FuelMonthDTO {
  entries: FuelEntryDTO[];
  totalCents: number;
  liters: number;
}

export interface CarOverviewDTO {
  vehicle: VehicleDTO | null;
  fuelMonthCents: number;
  fuelMonthLiters: number;
  fuelMonthCount: number;
  kmPerLiter: number | null;
  pricePerLiterCents: number | null;
  maintenanceYearCents: number;
  maintenanceCount: number;
  lastMaintenance: MaintenanceDTO | null;
  financing: LoanDTO | null;
}
