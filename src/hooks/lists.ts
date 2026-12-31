'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import type { ListDetailDTO, ListDTO } from '@/types/lists';

export const useLists = (enabled = true) =>
  useQuery({ queryKey: ['lists'], enabled, queryFn: () => api<ListDTO[]>('/api/lists') });

export const useList = (id: string) =>
  useQuery({ queryKey: ['lists', id], queryFn: () => api<ListDetailDTO>(`/api/lists/${id}`) });

export function useListMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  successMessage: string | null = null,
) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['lists'] });
      if (successMessage) toast.success(successMessage);
    },
    onError: (error: Error) => toast.error(error.message),
  });
}
