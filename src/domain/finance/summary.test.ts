import { describe, expect, it } from 'vitest';
import { consolidatedBalance, monthTotals, percentChange } from './summary';

const entries = [
  { type: 'INCOME', amountCents: 500000, paid: true, dueDate: '2026-10-05', monthKey: '2026-10' },
  { type: 'EXPENSE', amountCents: 150000, paid: true, dueDate: '2026-10-10', monthKey: '2026-10' },
  { type: 'EXPENSE', amountCents: 80000, paid: false, dueDate: '2026-10-12', monthKey: '2026-10' },
  { type: 'EXPENSE', amountCents: 20000, paid: false, dueDate: '2026-10-28', monthKey: '2026-10' },
];

describe('monthTotals', () => {
  it('calcula totais, pendentes e vencidas', () => {
    const totals = monthTotals(entries, '2026-10-20');
    expect(totals.incomeCents).toBe(500000);
    expect(totals.expenseCents).toBe(250000);
    expect(totals.paidExpenseCents).toBe(150000);
    expect(totals.pendingExpenseCents).toBe(100000);
    expect(totals.pendingCount).toBe(2);
    expect(totals.overdueCount).toBe(1);
    expect(totals.resultCents).toBe(250000);
  });

  it('sem lançamentos retorna zeros', () => {
    expect(monthTotals([], '2026-10-20')).toMatchObject({ expenseCents: 0, pendingCount: 0, resultCents: 0 });
  });
});

describe('consolidatedBalance', () => {
  it('soma saldo inicial e apenas lançamentos pagos', () => {
    expect(consolidatedBalance(100000, entries)).toBe(100000 + 500000 - 150000);
  });
});

describe('percentChange', () => {
  it('calcula variação percentual', () => {
    expect(percentChange(112, 100)).toBeCloseTo(12);
  });

  it('retorna null sem base de comparação', () => {
    expect(percentChange(100, 0)).toBeNull();
  });
});
