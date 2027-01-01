export const HABIT_MOMENTS = ['MORNING', 'AFTERNOON', 'EVENING', 'ANY'] as const;

export type HabitMoment = (typeof HABIT_MOMENTS)[number];

export interface HabitDTO {
  id: string;
  name: string;
  weekdays: number[];
  timesPerWeek: number | null;
  moment: HabitMoment;
  color: string;
  startDate: string;
  doneDays: string[];
}
