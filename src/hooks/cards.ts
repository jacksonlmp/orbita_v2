'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import type { CardDTO, InvoiceDTO, ValeCategoryDTO, ValeSummaryDTO } from '@/types/cards';
import { resolveMessage, type SuccessMessage } from './finance';

export const useCards = () => useQuery({ queryKey: ['cards'], queryFn: () => api<CardDTO[]>('/api/cards') });

export const useInvoice = (cardId: string | null, month: string) =>
  useQuery({
    queryKey: ['invoice', cardId, month],
    enabled: Boolean(cardId),
    queryFn: () => api<InvoiceDTO>(`/api/cards/${cardId}/invoice?month=${month}`),
  });

export const useVale = (month: string) =>
  useQuery({
    queryKey: ['vale', month],
    queryFn: () => api<ValeSummaryDTO>(`/api/vale?month=${month}`),
    placeholderData: (previous) => previous,
  });

export const useValeCategories = () =>
  useQuery({ queryKey: ['valeCategories'], queryFn: () => api<ValeCategoryDTO[]>('/api/vale/categories') });

export function useValeMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  successMessage: SuccessMessage<TVariables>,
) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async (_result, variables) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['vale'] }),
        client.invalidateQueries({ queryKey: ['valeCategories'] }),
      ]);
      toast.success(resolveMessage(successMessage, variables));
    },
    onError: (error: Error) => toast.error(error.message),
  });
}
