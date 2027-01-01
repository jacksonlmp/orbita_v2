import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { todayISO } from '@/lib/dates';
import { prisma } from '@/lib/db';
import { addDays } from '@/domain/habits/days';
import { createHabit, deleteHabit, listHabits, logHabit, updateHabit, type HabitInput } from '../habits';

const session = vi.hoisted(() => ({ userId: 'habits-user' }));

vi.mock('../context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../context')>()),
  currentUserId: () => session.userId,
}));

beforeAll(async () => {
  for (const id of ['habits-user', 'habits-other']) {
    await prisma.user.upsert({
      where: { id },
      update: {},
      create: { id, name: id, email: `${id}@orbita.local`, passwordHash: 'x' },
    });
  }
});

beforeEach(async () => {
  session.userId = 'habits-user';
  await prisma.habit.deleteMany();
});

const today = todayISO();

const water: HabitInput = {
  name: 'Beber água',
  weekdays: [1, 0, 2],
  timesPerWeek: null,
  moment: 'ANY',
  color: '#3B82F6',
  startDate: addDays(today, -3),
};

describe('habits', () => {
  it('marks and unmarks a day only once', async () => {
    const id = await createHabit(water);
    await logHabit(id, today, true);
    await logHabit(id, today, true);
    expect((await listHabits())[0]).toMatchObject({ weekdays: [0, 1, 2], doneDays: [today] });
    await logHabit(id, today, false);
    expect((await listHabits())[0].doneDays).toEqual([]);
  });

  it('rejects days that are in the future or before the start', async () => {
    const id = await createHabit(water);
    await expect(logHabit(id, addDays(today, 1), true)).rejects.toThrow(/ainda não chegou/);
    await expect(logHabit(id, addDays(today, -4), true)).rejects.toThrow(/anterior/);
  });

  it('removes the history with the habit', async () => {
    const id = await createHabit(water);
    await logHabit(id, today, true);
    await updateHabit(id, { ...water, timesPerWeek: 3 });
    await deleteHabit(id);
    expect(await prisma.habitLog.count()).toBe(0);
  });

  it('keeps habits private to their owner', async () => {
    const id = await createHabit(water);
    session.userId = 'habits-other';
    expect(await listHabits()).toEqual([]);
    expect(await logHabit(id, today, true)).toBe(false);
  });
});
