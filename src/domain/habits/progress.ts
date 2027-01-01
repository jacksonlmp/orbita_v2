import type { HabitDTO } from '@/types/habits';
import { addDays, dayRange, weekDays, weekdayOf, weekStart } from './days';

export type DayState = 'done' | 'missed' | 'pending' | 'off';

export const isWeekly = (habit: HabitDTO) => habit.timesPerWeek !== null;

export const isScheduled = (habit: HabitDTO, day: string) =>
  day >= habit.startDate && (isWeekly(habit) || habit.weekdays.includes(weekdayOf(day)));

export const isDone = (habit: HabitDTO, day: string) => habit.doneDays.includes(day);

export function stateOn(habit: HabitDTO, day: string, today: string): DayState {
  if (day > today || !isScheduled(habit, day)) return 'off';
  if (isDone(habit, day)) return 'done';
  if (day === today) return 'pending';
  return isWeekly(habit) ? 'off' : 'missed';
}

export const doneInWeek = (habit: HabitDTO, day: string) =>
  weekDays(day).filter((other) => other >= habit.startDate && isDone(habit, other)).length;

export function daySummary(habits: HabitDTO[], day: string) {
  const counted = habits.filter(
    (habit) => isScheduled(habit, day) && (!isWeekly(habit) || isDone(habit, day)),
  );
  const done = counted.filter((habit) => isDone(habit, day)).length;
  const total = counted.length;
  return { done, total, percent: total === 0 ? 0 : Math.floor((done / total) * 100) };
}

export interface Tally {
  done: number;
  expected: number;
}

export function tally(habit: HabitDTO, from: string, to: string, today: string): Tally {
  const first = from > habit.startDate ? from : habit.startDate;
  const last = to < today ? to : today;
  if (first > last) return { done: 0, expected: 0 };
  const days = dayRange(first, last);

  if (!isWeekly(habit)) {
    const counted = days.filter((day) => {
      const state = stateOn(habit, day, today);
      return state !== 'off' && state !== 'pending';
    });
    return { done: counted.filter((day) => isDone(habit, day)).length, expected: counted.length };
  }

  const weeks = new Map<string, string[]>();
  for (const day of days) weeks.set(weekStart(day), [...(weeks.get(weekStart(day)) ?? []), day]);
  let done = 0;
  let expected = 0;
  for (const inside of weeks.values()) {
    const hits = Math.min(inside.filter((day) => isDone(habit, day)).length, habit.timesPerWeek!);
    done += hits;
    expected += Math.max(hits, Math.floor((habit.timesPerWeek! * inside.length) / 7));
  }
  return { done, expected };
}

export function consistency(habits: HabitDTO[], from: string, to: string, today: string): number | null {
  const sum = habits.reduce(
    (total, habit) => {
      const one = tally(habit, from, to, today);
      return { done: total.done + one.done, expected: total.expected + one.expected };
    },
    { done: 0, expected: 0 },
  );
  return sum.expected === 0 ? null : Math.round((sum.done / sum.expected) * 100);
}

function outcomes(habit: HabitDTO, today: string): (boolean | null)[] {
  if (habit.startDate > today) return [];
  if (isWeekly(habit)) {
    const weeks: (boolean | null)[] = [];
    for (let start = weekStart(habit.startDate); start <= today; start = addDays(start, 7)) {
      const met = doneInWeek(habit, start) >= habit.timesPerWeek!;
      weeks.push(met ? true : start === weekStart(today) ? null : false);
    }
    return weeks;
  }
  return dayRange(habit.startDate, today).map((day) => {
    const state = stateOn(habit, day, today);
    if (state === 'off' || state === 'pending') return null;
    return state === 'done';
  });
}

export function streaks(habit: HabitDTO, today: string) {
  let current = 0;
  let best = 0;
  for (const outcome of outcomes(habit, today)) {
    if (outcome === null) continue;
    current = outcome ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return { current, best, unit: isWeekly(habit) ? ('semana' as const) : ('dia' as const) };
}

export const streakLabel = (count: number, unit: 'dia' | 'semana') =>
  `${count} ${unit}${count === 1 ? '' : 's'}`;

export function weekdayRates(habits: HabitDTO[], from: string, today: string) {
  const fixed = habits.filter((habit) => !isWeekly(habit));
  const days = from <= today ? dayRange(from, today) : [];
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => {
    let done = 0;
    let expected = 0;
    for (const day of days.filter((item) => weekdayOf(item) === weekday)) {
      for (const habit of fixed) {
        const one = tally(habit, day, day, today);
        done += one.done;
        expected += one.expected;
      }
    }
    return { weekday, percent: expected === 0 ? null : Math.round((done / expected) * 100) };
  });
}

export function dayScore(habits: HabitDTO[], day: string, today: string): number | null {
  return consistency(
    habits.filter((habit) => !isWeekly(habit)),
    day,
    day,
    today,
  );
}
