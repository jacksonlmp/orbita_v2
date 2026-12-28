'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ReserveDTO } from '@/types/finance';

export const useReserves = () =>
  useQuery({ queryKey: ['reserves'], queryFn: () => api<ReserveDTO[]>('/api/reserves') });
