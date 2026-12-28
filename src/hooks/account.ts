'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { AuditPageDTO, UserDTO } from '@/types/account';

export const useUser = () =>
  useQuery({ queryKey: ['me'], queryFn: () => api<UserDTO>('/api/auth/me'), staleTime: 60_000 });

export const useAudit = (page: number) =>
  useQuery({
    queryKey: ['audit', page],
    queryFn: () => api<AuditPageDTO>(`/api/account/audit?page=${page}`),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string }) => api<UserDTO>('/api/account', { method: 'PATCH', body }),
    onSuccess: (user) => {
      client.setQueryData(['me'], user);
      return client.invalidateQueries({ queryKey: ['audit'] });
    },
  });
}

export function useChangePassword() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { currentPassword: string; password: string; confirmPassword: string }) =>
      api('/api/account/password', { method: 'PUT', body }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['audit'] }),
  });
}

export const logout = async () => {
  await api('/api/auth/logout', { method: 'POST' });
  window.location.assign('/entrar');
};
