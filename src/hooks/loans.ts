'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { LoanDetailDTO, LoanDTO, LoanKind } from '@/types/loans';

export const useLoans = (kind: LoanKind = 'LOAN') =>
  useQuery({ queryKey: ['loans', kind], queryFn: () => api<LoanDTO[]>(`/api/loans?kind=${kind}`) });

export const useLoan = (id: string | null) =>
  useQuery({
    queryKey: ['loan', id],
    enabled: Boolean(id),
    queryFn: () => api<LoanDetailDTO>(`/api/loans/${id}`),
  });
