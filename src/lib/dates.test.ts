import { describe, expect, it } from 'vitest';
import { currentHour, currentMonthKey, todayISO } from './dates';

describe('current date in Brazil', () => {
  it('stays on the previous day while UTC has already turned', () => {
    const now = new Date('2027-01-01T02:30:00Z');
    expect([todayISO(now), currentMonthKey(now), currentHour(now)]).toEqual(['2026-12-31', '2026-12', 23]);
  });

  it('turns at midnight in Brazil', () => {
    const now = new Date('2027-01-01T03:00:00Z');
    expect([todayISO(now), currentMonthKey(now), currentHour(now)]).toEqual(['2027-01-01', '2027-01', 0]);
  });
});
