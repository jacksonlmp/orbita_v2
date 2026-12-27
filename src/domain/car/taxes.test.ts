import { describe, expect, it } from 'vitest';
import { monthlyDates, splitCents } from './taxes';

describe('splitCents', () => {
  it('distributes the remainder over the first installments', () => {
    expect(splitCents(1000, 3)).toEqual([334, 333, 333]);
  });
});

describe('monthlyDates', () => {
  it('keeps the day and clamps to the end of shorter months', () => {
    expect(monthlyDates('2027-01-31', 3)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
  });
});
