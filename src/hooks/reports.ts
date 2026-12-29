'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ReportDTO } from '@/types/finance';

export const useFinanceReport = (month: string) =>
  useQuery({
    queryKey: ['finance-report', month],
    queryFn: () => api<ReportDTO>(`/api/finance/report?month=${month}`),
    placeholderData: keepPreviousData,
  });
