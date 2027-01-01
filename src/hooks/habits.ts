'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import type { HabitDTO } from '@/types/habits';

export const useHabits = (enabled = true) =>
  useQuery({ queryKey: ['habits'], enabled, queryFn: () => api<HabitDTO[]>('/api/habits') });

export function useHabitMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
  successMessage: string | null = null,
) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['habits'] });
      if (successMessage) toast.success(successMessage);
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useHabitLog() {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, day, done }: { id: string; day: string; done: boolean }) =>
      api(`/api/habits/${id}/log`, { method: 'PUT', body: { day, done } }),
    onMutate: async ({ id, day, done }) => {
      await client.cancelQueries({ queryKey: ['habits'] });
      client.setQueryData<HabitDTO[]>(['habits'], (habits) =>
        habits?.map((habit) => {
          if (habit.id !== id) return habit;
          const others = habit.doneDays.filter((other) => other !== day);
          return { ...habit, doneDays: done ? [...others, day] : others };
        }),
      );
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => client.invalidateQueries({ queryKey: ['habits'] }),
  });
}
