'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import type { OccurrenceDTO, ReportDTO, TagDTO } from '@/types/todos';
import { resolveMessage, type SuccessMessage } from './finance';

export const useTags = () =>
  useQuery({ queryKey: ['todos', 'tags'], queryFn: () => api<TagDTO[]>('/api/todos/tags') });

export const useOccurrences = (from: string, to: string, overdue = false) =>
  useQuery({
    queryKey: ['todos', 'occurrences', from, to, overdue],
    queryFn: () =>
      api<OccurrenceDTO[]>(`/api/todos/occurrences?from=${from}&to=${to}${overdue ? '&overdue=1' : ''}`),
    placeholderData: (previous) => previous,
  });

export const useReport = (from: string, to: string) =>
  useQuery({
    queryKey: ['todos', 'report', from, to],
    queryFn: () => api<ReportDTO>(`/api/todos/report?from=${from}&to=${to}`),
    placeholderData: (previous) => previous,
  });

export function useTodoMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  successMessage: SuccessMessage<TVariables> | null,
) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async (_result, variables) => {
      await client.invalidateQueries({ queryKey: ['todos'] });
      if (successMessage) toast.success(resolveMessage(successMessage, variables));
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useToggleOccurrence() {
  return useTodoMutation(
    (occurrence: OccurrenceDTO) =>
      api('/api/todos/complete', {
        method: 'PUT',
        body: { taskId: occurrence.taskId, day: occurrence.day, done: !occurrence.completed },
      }),
    (occurrence) => (occurrence.completed ? 'Tarefa reaberta' : 'Tarefa concluída'),
  );
}
