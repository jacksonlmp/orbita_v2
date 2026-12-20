import { describe, expect, it } from 'vitest';
import { buildInstallmentPlan, splitInstallments } from './installments';
import { toISODate } from '@/lib/dates';

describe('splitInstallments', () => {
  it('soma das parcelas é igual ao total', () => {
    const parts = splitInstallments(10000, 3);
    expect(parts.reduce((sum, part) => sum + part, 0)).toBe(10000);
  });

  it('coloca o resto dos centavos na primeira parcela', () => {
    expect(splitInstallments(10000, 3)).toEqual([3334, 3333, 3333]);
  });

  it('divide igualmente quando exato', () => {
    expect(splitInstallments(9000, 3)).toEqual([3000, 3000, 3000]);
  });
});

describe('buildInstallmentPlan', () => {
  it('gera uma parcela por mês a partir do primeiro vencimento', () => {
    const plan = buildInstallmentPlan({ totalCents: 30000, count: 3, firstDueDate: '2026-11-15' });
    expect(plan.map((item) => item.monthKey)).toEqual(['2026-11', '2026-12', '2027-01']);
    expect(plan.map((item) => item.number)).toEqual([1, 2, 3]);
  });

  it('ajusta o dia para meses mais curtos', () => {
    const plan = buildInstallmentPlan({ totalCents: 30000, count: 3, firstDueDate: '2026-01-31' });
    expect(plan.map((item) => toISODate(item.dueDate))).toEqual(['2026-01-31', '2026-02-28', '2026-03-31']);
  });
});
