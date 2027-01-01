import { describe, expect, it } from 'vitest';
import type { HabitDTO } from '@/types/habits';
import { weekStart } from '../days';
import { consistency, daySummary, stateOn, streaks } from '../progress';

const habit = (extra: Partial<HabitDTO> = {}): HabitDTO => ({
  id: 'h',
  name: 'Hábito',
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  timesPerWeek: null,
  moment: 'ANY',
  color: '#3B82F6',
  startDate: '2027-01-04',
  doneDays: [],
  ...extra,
});

const days = (...list: string[]) => list;

describe('habits', () => {
  it('starts weeks on monday', () => {
    expect(weekStart('2027-01-04')).toBe('2027-01-04');
    expect(weekStart('2027-01-10')).toBe('2027-01-04');
  });

  it('ignores unscheduled days and does not break the streak while today is pending', () => {
    const gym = habit({ weekdays: [1, 3, 5], doneDays: days('2027-01-04', '2027-01-06', '2027-01-08') });
    expect(streaks(gym, '2027-01-11')).toMatchObject({ current: 3, best: 3 });
    expect(streaks(gym, '2027-01-12')).toMatchObject({ current: 0, best: 3 });
    expect(stateOn(gym, '2027-01-05', '2027-01-12')).toBe('off');
    expect(consistency([gym], '2027-01-04', '2027-01-11', '2027-01-11')).toBe(100);
  });

  it('measures weekly habits by the week', () => {
    const run = habit({ timesPerWeek: 3, doneDays: days('2027-01-05', '2027-01-07', '2027-01-09') });
    expect(streaks(run, '2027-01-12')).toMatchObject({ current: 1, unit: 'semana' });
    expect(consistency([run], '2027-01-04', '2027-01-10', '2027-01-12')).toBe(100);
  });

  it('summarises the day leaving weekly habits out until they are done', () => {
    const run = habit({ timesPerWeek: 3 });
    const bed = habit({ doneDays: days('2027-01-04') });
    expect(daySummary([bed, habit(), run], '2027-01-04')).toEqual({ done: 1, total: 2, percent: 50 });
  });
});
