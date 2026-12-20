import { describe, expect, it } from 'vitest';
import { isRecurrenceActiveIn, recurrenceDueDate } from './recurrence';
import { toISODate } from '@/lib/dates';

const base = { startMonth: '2026-03', endMonth: null, active: true, dayOfMonth: 31 };

describe('isRecurrenceActiveIn', () => {
  it('não gera antes do mês inicial', () => {
    expect(isRecurrenceActiveIn(base, '2026-02')).toBe(false);
  });

  it('gera a partir do mês inicial sem fim', () => {
    expect(isRecurrenceActiveIn(base, '2026-03')).toBe(true);
    expect(isRecurrenceActiveIn(base, '2030-12')).toBe(true);
  });

  it('respeita o mês final', () => {
    const ended = { ...base, endMonth: '2026-06' };
    expect(isRecurrenceActiveIn(ended, '2026-06')).toBe(true);
    expect(isRecurrenceActiveIn(ended, '2026-07')).toBe(false);
  });

  it('não gera quando inativa', () => {
    expect(isRecurrenceActiveIn({ ...base, active: false }, '2026-05')).toBe(false);
  });
});

describe('recurrenceDueDate', () => {
  it('ajusta dia 31 para o último dia do mês', () => {
    expect(toISODate(recurrenceDueDate(base, '2026-02'))).toBe('2026-02-28');
    expect(toISODate(recurrenceDueDate(base, '2028-02'))).toBe('2028-02-29');
    expect(toISODate(recurrenceDueDate(base, '2026-04'))).toBe('2026-04-30');
    expect(toISODate(recurrenceDueDate(base, '2026-05'))).toBe('2026-05-31');
  });
});
