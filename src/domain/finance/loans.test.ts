import { describe, expect, it } from 'vitest';
import { toISODate } from '@/lib/dates';
import { buildLoanSchedule } from './loans';

describe('buildLoanSchedule', () => {
  it('gera uma parcela por mês mantendo o dia', () => {
    const schedule = buildLoanSchedule('2026-12-15', 3);
    expect(schedule.map((item) => toISODate(item.dueDate))).toEqual([
      '2026-12-15',
      '2027-01-15',
      '2027-02-15',
    ]);
  });

  it('ajusta o dia 31 em meses curtos', () => {
    const schedule = buildLoanSchedule('2027-01-31', 3);
    expect(schedule.map((item) => toISODate(item.dueDate))).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
    ]);
  });

  it('com parcelas já pagas, a data informada é a da próxima parcela', () => {
    const schedule = buildLoanSchedule('2026-12-20', 12, 4);
    expect(toISODate(schedule[0].dueDate)).toBe('2026-08-20');
    expect(toISODate(schedule[4].dueDate)).toBe('2026-12-20');
    expect(schedule[4].number).toBe(5);
    expect(schedule[11].monthKey).toBe('2027-07');
  });

  it('cruza a virada de ano ao voltar no tempo', () => {
    const schedule = buildLoanSchedule('2026-02-10', 6, 3);
    expect(toISODate(schedule[0].dueDate)).toBe('2025-11-10');
  });
});
