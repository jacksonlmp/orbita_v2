'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import type {
  CarOverviewDTO,
  FuelFlowPointDTO,
  FuelMonthDTO,
  MaintenanceDTO,
  VehiclesDTO,
} from '@/types/car';
import type { InsuranceDTO } from '@/types/car-insurance';
import type { VehicleTaxDTO } from '@/types/car-taxes';
import { resolveMessage, type SuccessMessage } from './finance';

export const useCarOverview = () =>
  useQuery({ queryKey: ['car', 'overview'], queryFn: () => api<CarOverviewDTO>('/api/car/overview') });

export const useVehicles = () =>
  useQuery({ queryKey: ['car', 'vehicles'], queryFn: () => api<VehiclesDTO>('/api/car/vehicles') });

export const useMaintenance = () =>
  useQuery({
    queryKey: ['car', 'maintenance'],
    queryFn: () => api<MaintenanceDTO[]>('/api/car/maintenance'),
  });

export const useFuelMonth = (month: string) =>
  useQuery({
    queryKey: ['car', 'fuel', month],
    queryFn: () => api<FuelMonthDTO>(`/api/car/fuel?month=${month}`),
  });

export const useFuelFlow = (from: string, to: string) =>
  useQuery({
    queryKey: ['car', 'fuel-flow', from, to],
    queryFn: () => api<FuelFlowPointDTO[]>(`/api/car/fuel/flow?from=${from}&to=${to}`),
    placeholderData: (previous) => previous,
  });

export const useVehicleTaxes = () =>
  useQuery({ queryKey: ['car', 'taxes'], queryFn: () => api<VehicleTaxDTO[]>('/api/car/taxes') });

export const useInsurances = () =>
  useQuery({ queryKey: ['car', 'insurance'], queryFn: () => api<InsuranceDTO[]>('/api/car/insurance') });

export function useCarMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  successMessage: SuccessMessage<TVariables>,
) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async (_result, variables) => {
      await Promise.all(
        ['car', 'loans', 'loan', 'entries', 'summary', 'flow', 'upcoming'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
      toast.success(resolveMessage(successMessage, variables));
    },
    onError: (error: Error) => toast.error(error.message),
  });
}
