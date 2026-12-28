'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import type { DashboardLayout } from '@/domain/dashboard/layout';

const key = ['dashboard-layout'] as const;

export const useDashboardLayout = () =>
  useQuery({ queryKey: key, queryFn: () => api<DashboardLayout>('/api/dashboard') });

export function useSaveDashboardLayout() {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (layout: DashboardLayout) =>
      api<DashboardLayout>('/api/dashboard', { method: 'PUT', body: layout }),
    onSuccess: (layout) => {
      client.setQueryData(key, layout);
      toast.success('Dashboard atualizada');
    },
    onError: (error: Error) => toast.error(error.message),
  });
}
