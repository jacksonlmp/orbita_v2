import type { Milestone, Project } from '@prisma/client';
import { daysBetween, isPastDue, projectProgress } from '@/domain/projects/progress';
import { addDays, eachDay } from '@/domain/todos/schedule';
import { todayISO } from '@/lib/dates';
import { prisma } from '@/lib/db';
import type {
  MilestoneDTO,
  ProjectDTO,
  ProjectInput,
  ProjectReportDTO,
  ProjectsOverviewDTO,
  ProjectStatus,
} from '@/types/projects';

const STALLED_AFTER_DAYS = 14;

export const toMilestoneDTO = (milestone: Milestone): MilestoneDTO => ({
  id: milestone.id,
  projectId: milestone.projectId,
  title: milestone.title,
  date: milestone.date,
  done: milestone.done,
});

const projectInclude = {
  _count: { select: { notes: true } },
  milestones: true,
  boards: { select: { columns: { select: { isDone: true, cards: { select: { dueDate: true } } } } } },
} as const;

type ProjectWithStats = Project & {
  _count: { notes: number };
  milestones: Milestone[];
  boards: { columns: { isDone: boolean; cards: { dueDate: string | null }[] }[] }[];
};

function toProjectDTO(project: ProjectWithStats, today: string): ProjectDTO {
  let cardCount = 0;
  let doneCardCount = 0;
  let overdueCardCount = 0;
  for (const board of project.boards) {
    for (const column of board.columns) {
      cardCount += column.cards.length;
      if (column.isDone) doneCardCount += column.cards.length;
      else overdueCardCount += column.cards.filter((card) => isPastDue(card.dueDate, today, false)).length;
    }
  }
  const doneMilestones = project.milestones.filter((milestone) => milestone.done);
  const next = project.milestones
    .filter((milestone) => !milestone.done)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    color: project.color,
    status: project.status as ProjectStatus,
    startDate: project.startDate,
    dueDate: project.dueDate,
    progress: projectProgress({
      cards: cardCount,
      doneCards: doneCardCount,
      milestones: project.milestones.length,
      doneMilestones: doneMilestones.length,
    }),
    cardCount,
    doneCardCount,
    overdueCardCount,
    noteCount: project._count.notes,
    milestoneCount: project.milestones.length,
    doneMilestoneCount: doneMilestones.length,
    nextMilestone: next ? { id: next.id, title: next.title, date: next.date } : null,
    updatedAt: project.updatedAt.toISOString(),
  };
}

export async function listProjects(): Promise<ProjectDTO[]> {
  const today = todayISO();
  const projects = await prisma.project.findMany({ include: projectInclude, orderBy: { createdAt: 'asc' } });
  return projects.map((project) => toProjectDTO(project, today));
}

export async function getProject(id: string): Promise<ProjectDTO | null> {
  const project = await prisma.project.findUnique({ where: { id }, include: projectInclude });
  return project ? toProjectDTO(project, todayISO()) : null;
}

export async function createProject(input: ProjectInput): Promise<string> {
  const project = await prisma.project.create({ data: input });
  await prisma.board.create({
    data: {
      projectId: project.id,
      name: 'Quadro principal',
      position: 0,
      columns: {
        create: [
          { name: 'A fazer', position: 0 },
          { name: 'Em andamento', position: 1 },
          { name: 'Concluído', position: 2, isDone: true },
        ],
      },
    },
  });
  return project.id;
}

export async function updateProject(id: string, input: ProjectInput): Promise<boolean> {
  if (!(await prisma.project.findUnique({ where: { id } }))) return false;
  await prisma.project.update({ where: { id }, data: input });
  return true;
}

export async function deleteProject(id: string): Promise<boolean> {
  if (!(await prisma.project.findUnique({ where: { id } }))) return false;
  await prisma.project.delete({ where: { id } });
  return true;
}

export async function listMilestones(projectId?: string): Promise<MilestoneDTO[]> {
  const milestones = await prisma.milestone.findMany({
    where: projectId ? { projectId } : undefined,
    orderBy: [{ date: 'asc' }, { title: 'asc' }],
  });
  return milestones.map(toMilestoneDTO);
}

export async function createMilestone(input: {
  projectId: string;
  title: string;
  date: string;
  done: boolean;
}): Promise<string | null> {
  if (!(await prisma.project.findUnique({ where: { id: input.projectId } }))) return null;
  return (await prisma.milestone.create({ data: input })).id;
}

export async function updateMilestone(
  id: string,
  input: { title?: string; date?: string; done?: boolean },
): Promise<boolean> {
  if (!(await prisma.milestone.findUnique({ where: { id } }))) return false;
  await prisma.milestone.update({ where: { id }, data: input });
  return true;
}

export async function deleteMilestone(id: string): Promise<boolean> {
  if (!(await prisma.milestone.findUnique({ where: { id } }))) return false;
  await prisma.milestone.delete({ where: { id } });
  return true;
}

export async function getOverview(): Promise<ProjectsOverviewDTO> {
  const today = todayISO();
  const projects = await listProjects();
  const active = projects.filter((project) => project.status === 'ACTIVE');
  const byId = new Map(projects.map((project) => [project.id, project]));
  const milestones = await prisma.milestone.findMany({
    where: { done: false, date: { gte: today } },
    orderBy: { date: 'asc' },
    take: 8,
  });
  return {
    activeProjects: active,
    upcomingMilestones: milestones
      .filter((milestone) => byId.get(milestone.projectId)?.status === 'ACTIVE')
      .slice(0, 5)
      .map((milestone) => ({
        ...toMilestoneDTO(milestone),
        projectName: byId.get(milestone.projectId)?.name ?? '',
        projectColor: byId.get(milestone.projectId)?.color ?? '#6B7280',
      })),
    overdueCards: active.reduce((sum, project) => sum + project.overdueCardCount, 0),
    noteCount: projects.reduce((sum, project) => sum + project.noteCount, 0),
  };
}

export async function getReport(from: string, to: string): Promise<ProjectReportDTO> {
  const today = todayISO();
  const projects = await prisma.project.findMany({
    include: {
      ...projectInclude,
      notes: { select: { createdAt: true, updatedAt: true } },
      boards: {
        select: {
          columns: {
            select: { isDone: true, cards: { select: { dueDate: true, doneAt: true, createdAt: true } } },
          },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  const weekStarts: string[] = [];
  for (let cursor = from; cursor <= to; cursor = addDays(cursor, 7)) weekStarts.push(cursor);
  const weekCounts = new Map(weekStarts.map((day) => [day, 0]));
  const inRange = new Set(eachDay(from, to));

  let completedCards = 0;
  let notesCreated = 0;
  let overdueCards = 0;
  const stalled: ProjectReportDTO['stalled'] = [];
  const rows: ProjectReportDTO['projects'] = [];

  for (const project of projects) {
    const dto = toProjectDTO(project, today);
    rows.push({
      id: project.id,
      name: project.name,
      color: project.color,
      progress: dto.progress,
      done: dto.doneCardCount,
      total: dto.cardCount,
    });
    if (project.status === 'ACTIVE') overdueCards += dto.overdueCardCount;

    let lastActivity = project.updatedAt.toISOString().slice(0, 10);
    const touch = (value: string) => {
      if (value > lastActivity) lastActivity = value;
    };

    for (const note of project.notes) {
      touch(note.updatedAt.toISOString().slice(0, 10));
      if (inRange.has(note.createdAt.toISOString().slice(0, 10))) notesCreated += 1;
    }
    for (const board of project.boards) {
      for (const column of board.columns) {
        for (const card of column.cards) {
          touch(card.createdAt.toISOString().slice(0, 10));
          if (card.doneAt) {
            touch(card.doneAt);
            if (inRange.has(card.doneAt)) {
              completedCards += 1;
              const bucket = [...weekStarts].reverse().find((start) => start <= card.doneAt!);
              if (bucket) weekCounts.set(bucket, (weekCounts.get(bucket) ?? 0) + 1);
            }
          }
        }
      }
    }

    const idle = daysBetween(lastActivity, today);
    if (project.status === 'ACTIVE' && idle >= STALLED_AFTER_DAYS) {
      stalled.push({ id: project.id, name: project.name, color: project.color, daysIdle: idle });
    }
  }

  return {
    from,
    to,
    activeProjects: projects.filter((project) => project.status === 'ACTIVE').length,
    completedCards,
    overdueCards,
    notesCreated,
    weeks: weekStarts.map((weekStart) => ({ weekStart, count: weekCounts.get(weekStart) ?? 0 })),
    projects: rows,
    stalled: stalled.sort((a, b) => b.daysIdle - a.daysIdle),
  };
}
