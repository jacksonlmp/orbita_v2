'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import type {
  CategoryDTO,
  EntryDTO,
  FlowPointDTO,
  ModuleDTO,
  RecurringDTO,
  SummaryDTO,
} from '@/types/finance';

export const keys = {
  entries: (month: string) => ['entries', month] as const,
  summary: (month: string) => ['summary', month] as const,
  flow: (from: string, to: string) => ['flow', from, to] as const,
  upcoming: ['upcoming'] as const,
  categories: ['categories'] as const,
  recurring: ['recurring'] as const,
  modules: ['modules'] as const,
  settings: ['settings'] as const,
};

export const useEntries = (month: string) =>
  useQuery({ queryKey: keys.entries(month), queryFn: () => api<EntryDTO[]>(`/api/entries?month=${month}`) });

export const useSummary = (month: string) =>
  useQuery({
    queryKey: keys.summary(month),
    queryFn: () => api<SummaryDTO>(`/api/finance/summary?month=${month}`),
  });

export const useFlow = (from: string, to: string) =>
  useQuery({
    queryKey: keys.flow(from, to),
    queryFn: () => api<FlowPointDTO[]>(`/api/finance/flow?from=${from}&to=${to}`),
    placeholderData: (previous) => previous,
  });

export const useUpcoming = (limit = 5) =>
  useQuery({
    queryKey: [...keys.upcoming, limit],
    queryFn: () => api<EntryDTO[]>(`/api/finance/upcoming?limit=${limit}`),
  });

export const useCategories = () =>
  useQuery({ queryKey: keys.categories, queryFn: () => api<CategoryDTO[]>('/api/categories') });

export const useRecurring = () =>
  useQuery({ queryKey: keys.recurring, queryFn: () => api<RecurringDTO[]>('/api/recurring') });

export const useModules = () =>
  useQuery({ queryKey: keys.modules, queryFn: () => api<ModuleDTO[]>('/api/modules') });

export const useSettings = () =>
  useQuery({ queryKey: keys.settings, queryFn: () => api<{ openingBalanceCents: number }>('/api/settings') });

export function useInvalidateFinance() {
  const client = useQueryClient();
  return () =>
    Promise.all(
      [
        'entries',
        'summary',
        'flow',
        'upcoming',
        'recurring',
        'settings',
        'cards',
        'invoice',
        'loans',
        'loan',
        'car',
        'reserves',
        'finance-report',
      ].map((key) => client.invalidateQueries({ queryKey: [key] })),
    );
}

export type SuccessMessage<TVariables> = string | ((variables: TVariables) => string);

export const resolveMessage = <TVariables>(message: SuccessMessage<TVariables>, variables: TVariables) =>
  typeof message === 'function' ? message(variables) : message;

export function useFinanceMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  successMessage: SuccessMessage<TVariables>,
) {
  const invalidate = useInvalidateFinance();
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async (_result, variables) => {
      await invalidate();
      toast.success(resolveMessage(successMessage, variables));
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useCategoryMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  successMessage: SuccessMessage<TVariables>,
) {
  const client = useQueryClient();
  const invalidate = useInvalidateFinance();
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async (_result, variables) => {
      await client.invalidateQueries({ queryKey: keys.categories });
      await invalidate();
      toast.success(resolveMessage(successMessage, variables));
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useModuleMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
      api(`/api/modules/${key}`, { method: 'PATCH', body: { enabled } }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.modules }),
  });
}

export function useModuleOrderMutation() {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (keys: string[]) => api('/api/modules/order', { method: 'PUT', body: { keys } }),
    onMutate: async (order: string[]) => {
      await client.cancelQueries({ queryKey: keys.modules });
      const previous = client.getQueryData<ModuleDTO[]>(keys.modules);
      client.setQueryData<ModuleDTO[]>(keys.modules, (modules) =>
        modules ? [...modules].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)) : modules,
      );
      return { previous };
    },
    onError: (error: Error, _keys, context) => {
      client.setQueryData(keys.modules, context?.previous);
      toast.error(error.message);
    },
    onSettled: () => client.invalidateQueries({ queryKey: keys.modules }),
  });
}
