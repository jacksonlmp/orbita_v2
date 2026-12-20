'use client';

import { MonthStrip, stripRange } from '@/components/ui/month-strip';
import { useFlow } from '@/hooks/finance';

export function MonthFlow({ month, onSelect }: { month: string; onSelect: (month: string) => void }) {
  const { from, to } = stripRange(month);
  const { data } = useFlow(from, to);
  return (
    <MonthStrip
      month={month}
      onSelect={onSelect}
      subtitle="Gastos por mês"
      valueOf={(key) => data?.find((point) => point.month === key)?.expenseCents ?? 0}
    />
  );
}
