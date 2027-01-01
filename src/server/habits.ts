import type { Habit, HabitLog } from '@prisma/client';
import { todayISO } from '@/lib/dates';
import { prisma } from '@/lib/db';
import { badRequest } from '@/lib/errors';
import type { HabitDTO, HabitMoment } from '@/types/habits';

export interface HabitInput {
  name: string;
  weekdays: number[];
  timesPerWeek: number | null;
  moment: HabitMoment;
  color: string;
  startDate: string;
}

const toData = (input: HabitInput) => ({
  ...input,
  weekdays: [...new Set(input.weekdays)].sort().join(','),
});

const toDTO = (habit: Habit & { logs: HabitLog[] }): HabitDTO => ({
  id: habit.id,
  name: habit.name,
  weekdays: habit.weekdays.split(',').filter(Boolean).map(Number),
  timesPerWeek: habit.timesPerWeek,
  moment: habit.moment as HabitMoment,
  color: habit.color,
  startDate: habit.startDate,
  doneDays: habit.logs.map((log) => log.day),
});

export async function listHabits(): Promise<HabitDTO[]> {
  const habits = await prisma.habit.findMany({ include: { logs: true }, orderBy: { createdAt: 'asc' } });
  return habits.map(toDTO);
}

export async function createHabit(input: HabitInput): Promise<string> {
  const habit = await prisma.habit.create({ data: toData(input) });
  return habit.id;
}

export async function updateHabit(id: string, input: HabitInput): Promise<boolean> {
  if (!(await prisma.habit.findUnique({ where: { id } }))) return false;
  await prisma.habit.update({ where: { id }, data: toData(input) });
  return true;
}

export async function deleteHabit(id: string): Promise<boolean> {
  if (!(await prisma.habit.findUnique({ where: { id } }))) return false;
  await prisma.habit.delete({ where: { id } });
  return true;
}

export async function logHabit(habitId: string, day: string, done: boolean): Promise<boolean> {
  const habit = await prisma.habit.findUnique({ where: { id: habitId } });
  if (!habit) return false;
  if (day > todayISO()) throw badRequest('Não é possível marcar um dia que ainda não chegou');
  if (day < habit.startDate) throw badRequest('Esse dia é anterior ao início do hábito');
  if (!done) {
    await prisma.habitLog.deleteMany({ where: { habitId, day } });
    return true;
  }
  await prisma.habitLog.upsert({
    where: { habitId_day: { habitId, day } },
    update: {},
    create: { habitId, day },
  });
  return true;
}
