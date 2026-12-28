import type { Tag, Task, TaskCompletion } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest } from '@/lib/http';
import { todayISO } from '@/lib/dates';
import {
  currentStreak,
  eachDay,
  parseRepeatDays,
  serializeRepeatDays,
  weekdayOf,
} from '@/domain/todos/schedule';
import type { OccurrenceDTO, ReportDTO, TagDTO, TaskInput } from '@/types/todos';
import { currentUserId } from './context';

const SEEDED_KEY = 'todoTagsSeeded';

const DEFAULT_TAGS = [
  { name: 'WORK', color: '#3B82F6' },
  { name: 'CASA', color: '#22C55E' },
  { name: 'STUDY', color: '#8B5CF6' },
  { name: 'SAÚDE', color: '#EF4444' },
  { name: 'FINANÇAS', color: '#F59E0B' },
];

export const toTagDTO = (tag: Tag): TagDTO => ({ id: tag.id, name: tag.name, color: tag.color });

export async function listTags(): Promise<TagDTO[]> {
  const seeded = await prisma.setting.findUnique({
    where: { userId_key: { userId: currentUserId(), key: SEEDED_KEY } },
  });
  if (!seeded) {
    if ((await prisma.tag.count()) === 0) await prisma.tag.createMany({ data: DEFAULT_TAGS });
    await prisma.setting.create({ data: { key: SEEDED_KEY, value: '1' } });
  }
  const tags = await prisma.tag.findMany({ orderBy: { createdAt: 'asc' } });
  return tags.map(toTagDTO);
}

export async function createTag(input: { name: string; color: string }): Promise<TagDTO | 'duplicate'> {
  const name = input.name.toUpperCase();
  if (await prisma.tag.findUnique({ where: { userId_name: { userId: currentUserId(), name } } }))
    return 'duplicate';
  return toTagDTO(await prisma.tag.create({ data: { name, color: input.color } }));
}

export async function deleteTag(id: string): Promise<boolean> {
  const existing = await prisma.tag.findUnique({ where: { id } });
  if (!existing) return false;
  await prisma.tag.delete({ where: { id } });
  return true;
}

export async function createTask(input: TaskInput): Promise<string> {
  const task = await prisma.task.create({
    data: {
      title: input.title,
      description: input.description,
      date: input.date,
      deadline: input.deadline,
      priority: input.priority,
      repeatDays: serializeRepeatDays(input.repeatDays),
      tags: { connect: input.tagIds.map((id) => ({ id })) },
    },
  });
  return task.id;
}

export async function updateTask(id: string, input: TaskInput): Promise<boolean> {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) return false;
  const recurring = input.repeatDays.length > 0;
  await prisma.$transaction(async (tx) => {
    await tx.task.update({
      where: { id },
      data: {
        title: input.title,
        description: input.description,
        date: input.date,
        deadline: input.deadline,
        priority: input.priority,
        repeatDays: serializeRepeatDays(input.repeatDays),
        tags: { set: input.tagIds.map((tagId) => ({ id: tagId })) },
      },
    });
    if (!recurring && existing.repeatDays === null && existing.date !== input.date) {
      await tx.taskCompletion.updateMany({
        where: { taskId: id, occurrenceDay: existing.date },
        data: { occurrenceDay: input.date },
      });
    }
  });
  return true;
}

export async function moveTask(id: string, date: string): Promise<boolean> {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) return false;
  if (existing.repeatDays) throw badRequest('Tarefas recorrentes não podem ser movidas para outro dia');
  await prisma.$transaction([
    prisma.task.update({ where: { id }, data: { date } }),
    prisma.taskCompletion.updateMany({
      where: { taskId: id, occurrenceDay: existing.date },
      data: { occurrenceDay: date },
    }),
  ]);
  return true;
}

export async function deleteTask(id: string): Promise<boolean> {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) return false;
  await prisma.task.delete({ where: { id } });
  return true;
}

export async function setCompletion(taskId: string, day: string, done: boolean): Promise<boolean> {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return false;
  if (done) {
    await prisma.taskCompletion.upsert({
      where: { taskId_occurrenceDay: { taskId, occurrenceDay: day } },
      update: {},
      create: { taskId, occurrenceDay: day, completedDay: todayISO() },
    });
  } else {
    await prisma.taskCompletion.deleteMany({ where: { taskId, occurrenceDay: day } });
  }
  return true;
}

type TaskWithRelations = Task & { tags: Tag[]; completions: TaskCompletion[] };

export async function listOccurrences(
  from: string,
  to: string,
  includeOverdue: boolean,
): Promise<OccurrenceDTO[]> {
  const today = todayISO();
  const tasks: TaskWithRelations[] = await prisma.task.findMany({
    where: {
      OR: [
        { repeatDays: null, date: { gte: from, lte: to } },
        { repeatDays: { not: null }, date: { lte: to } },
        ...(includeOverdue ? [{ repeatDays: null, date: { lt: from } }] : []),
      ],
    },
    include: { tags: true, completions: { where: { occurrenceDay: { lte: to } } } },
  });

  const rows: { occurrence: OccurrenceDTO; createdAt: number }[] = [];
  for (const task of tasks) {
    const repeatDays = parseRepeatDays(task.repeatDays);
    const base = {
      taskId: task.id,
      title: task.title,
      description: task.description,
      priority: task.priority,
      tags: task.tags.map(toTagDTO),
      repeatDays,
      date: task.date,
      deadline: task.deadline,
    };
    const push = (day: string) => {
      const completed = task.completions.some((completion) => completion.occurrenceDay === day);
      rows.push({
        createdAt: task.createdAt.getTime(),
        occurrence: { ...base, key: `${task.id}:${day}`, day, completed, overdue: !completed && day < today },
      });
    };
    if (repeatDays.length > 0) {
      const start = task.date > from ? task.date : from;
      for (const day of eachDay(start, to)) {
        if (repeatDays.includes(weekdayOf(day))) push(day);
      }
    } else if (task.date >= from && task.date <= to) {
      push(task.date);
    } else if (
      includeOverdue &&
      task.date < from &&
      !task.completions.some((c) => c.occurrenceDay === task.date)
    ) {
      push(task.date);
    }
  }

  return rows
    .sort(
      (a, b) =>
        a.occurrence.day.localeCompare(b.occurrence.day) ||
        a.occurrence.priority - b.occurrence.priority ||
        a.createdAt - b.createdAt,
    )
    .map((row) => row.occurrence);
}

export async function getReport(from: string, to: string): Promise<ReportDTO> {
  const completions = await prisma.taskCompletion.findMany({
    where: { completedDay: { gte: from, lte: to } },
    include: { task: { include: { tags: true } } },
    orderBy: { completedAt: 'desc' },
  });

  const counts = new Map<string, number>();
  const byTag = new Map<string, { id: string | null; name: string; color: string; count: number }>();
  const history = new Map<string, ReportDTO['history'][number]['items']>();

  for (const completion of completions) {
    counts.set(completion.completedDay, (counts.get(completion.completedDay) ?? 0) + 1);
    const tags = completion.task.tags;
    if (tags.length === 0) {
      const entry = byTag.get('none') ?? { id: null, name: 'Sem etiqueta', color: '#6B7280', count: 0 };
      entry.count += 1;
      byTag.set('none', entry);
    }
    for (const tag of tags) {
      const entry = byTag.get(tag.id) ?? { id: tag.id, name: tag.name, color: tag.color, count: 0 };
      entry.count += 1;
      byTag.set(tag.id, entry);
    }
    const items = history.get(completion.completedDay) ?? [];
    items.push({ id: completion.id, title: completion.task.title, tags: tags.map(toTagDTO) });
    history.set(completion.completedDay, items);
  }

  const days = eachDay(from, to).map((day) => ({ day, count: counts.get(day) ?? 0 }));
  const best = days.reduce<{ day: string; count: number } | null>(
    (current, item) => (item.count > 0 && (!current || item.count > current.count) ? item : current),
    null,
  );
  const allDays = await prisma.taskCompletion.findMany({
    distinct: ['completedDay'],
    select: { completedDay: true },
  });

  return {
    from,
    to,
    total: completions.length,
    averagePerDay: days.length > 0 ? completions.length / days.length : 0,
    bestDay: best,
    streak: currentStreak(new Set(allDays.map((item) => item.completedDay)), todayISO()),
    days,
    byTag: [...byTag.values()].sort((a, b) => b.count - a.count),
    history: [...history.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([day, items]) => ({ day, items })),
  };
}
