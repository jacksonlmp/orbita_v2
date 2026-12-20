import { describe, expect, it } from 'vitest';
import { buildCardInstallments, invoiceMonthFor } from './cards';

describe('invoiceMonthFor', () => {
  it('compra antes do fechamento cai na fatura que vence no mesmo mês quando vencimento é depois do fechamento', () => {
    expect(invoiceMonthFor('2026-12-03', 10, 17)).toBe('2026-12');
  });

  it('compra depois do fechamento vai para a fatura seguinte', () => {
    expect(invoiceMonthFor('2026-12-11', 10, 17)).toBe('2027-01');
  });

  it('vencimento antes do fechamento empurra a fatura para o mês seguinte', () => {
    expect(invoiceMonthFor('2026-12-20', 25, 5)).toBe('2027-01');
    expect(invoiceMonthFor('2026-12-28', 25, 5)).toBe('2027-02');
  });

  it('dia do fechamento ainda entra na fatura corrente', () => {
    expect(invoiceMonthFor('2026-12-10', 10, 17)).toBe('2026-12');
  });
});

describe('buildCardInstallments', () => {
  it('gera uma parcela por fatura e soma o total', () => {
    const items = buildCardInstallments({
      totalCents: 10000,
      count: 3,
      purchaseDate: '2026-12-11',
      closingDay: 10,
      dueDay: 17,
    });
    expect(items.map((item) => item.invoiceMonth)).toEqual(['2027-01', '2027-02', '2027-03']);
    expect(items.reduce((sum, item) => sum + item.amountCents, 0)).toBe(10000);
  });
});
