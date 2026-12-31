import { describe, expect, it } from 'vitest';
import { paceOf } from '../goals';

const list = (percent: number, dueDate: string | null = '2027-12-31') => ({
  dueDate,
  createdDay: '2027-01-01',
  progress: { done: 0, total: 4, percent },
});

describe('paceOf', () => {
  it('compares the progress with the time already spent', () => {
    expect(paceOf(list(10), '2027-07-01')).toBe('behind');
    expect(paceOf(list(45), '2027-07-01')).toBe('onTrack');
    expect(paceOf(list(90), '2028-01-02')).toBe('late');
    expect(paceOf(list(100), '2028-01-02')).toBe('done');
    expect(paceOf(list(10, null), '2027-07-01')).toBeNull();
  });
});
