import { todayISO } from '@/lib/dates';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/db';
import { rangeQuerySchema } from '@/lib/validators';
import { createPurchases, deletePurchase } from '../cards';
import { ensureRecurringForMonth, updateEntry } from '../finance';
import { createTask, moveTask, setCompletion, updateTask } from '../todos';
import {
  createBoard,
  createCard,
  createColumn,
  deleteColumn,
  getBoard,
  moveCard,
  updateColumn,
} from '../boards';
import { createNote, getGraph, getNote, listNotes, updateNote } from '../notes';
import { createMilestone, createProject, deleteProject, getProject, getReport } from '../projects';
import { createVehicle, listVehicles } from '../vehicles';
import { createVehicleTaxes, listVehicleTaxes, updateVehicleTax } from '../taxes';

const session = vi.hoisted(() => ({ userId: 'test-user' }));

vi.mock('../context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../context')>()),
  currentUserId: () => session.userId,
}));

beforeAll(async () => {
  await prisma.user.upsert({
    where: { id: session.userId },
    update: {},
    create: { id: session.userId, name: 'Teste', email: 'teste@orbita.local', passwordHash: 'x' },
  });
});

async function reset() {
  await prisma.project.deleteMany();
  await prisma.taskCompletion.deleteMany();
  await prisma.task.deleteMany();
  await prisma.cardPurchase.deleteMany();
  await prisma.entry.deleteMany();
  await prisma.recurring.deleteMany();
  await prisma.card.deleteMany();
  await prisma.maintenance.deleteMany();
  await prisma.fuelEntry.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.setting.deleteMany();
}

beforeEach(reset);

const taskInput = (overrides: Partial<Parameters<typeof createTask>[0]> = {}) => ({
  title: 'Tarefa',
  description: null,
  date: '2026-12-21',
  deadline: null,
  priority: 4,
  tagIds: [],
  repeatDays: [],
  ...overrides,
});

describe('recurring entries', () => {
  it('rejects moving a recurring entry to another month', async () => {
    const recurring = await prisma.recurring.create({
      data: {
        type: 'EXPENSE',
        description: 'Aluguel',
        amountCents: 100000,
        dayOfMonth: 10,
        startMonth: '2026-12',
      },
    });
    await ensureRecurringForMonth('2026-12');
    const entry = await prisma.entry.findFirstOrThrow({ where: { recurringId: recurring.id } });

    await expect(updateEntry(entry.id, { dueDate: '2027-01-10' })).rejects.toThrow(/mesmo mês/);
    const moved = await updateEntry(entry.id, { dueDate: '2026-12-15' });
    expect(moved?.monthKey).toBe('2026-12');
    expect(await prisma.entry.count({ where: { recurringId: recurring.id } })).toBe(1);
  });
});

describe('tasks', () => {
  it('keeps completions unique when a recurring task becomes one-off', async () => {
    const id = await createTask(taskInput({ repeatDays: [1, 2, 3, 4, 5], date: '2026-12-14' }));
    await setCompletion(id, '2026-12-14', true);
    await setCompletion(id, '2026-12-15', true);

    await expect(updateTask(id, taskInput({ date: '2026-12-30' }))).resolves.toBe(true);
    expect(await prisma.taskCompletion.count({ where: { taskId: id } })).toBe(2);
  });

  it('moves the completion of a one-off task together with its date', async () => {
    const id = await createTask(taskInput());
    await setCompletion(id, '2026-12-21', true);
    await moveTask(id, '2026-12-25');
    const completion = await prisma.taskCompletion.findFirstOrThrow({ where: { taskId: id } });
    expect(completion.occurrenceDay).toBe('2026-12-25');
  });

  it('refuses to move a recurring task', async () => {
    const id = await createTask(taskInput({ repeatDays: [1] }));
    await expect(moveTask(id, '2026-12-25')).rejects.toThrow(/recorrentes/);
  });
});

describe('card invoices', () => {
  it('blocks purchase changes on a paid invoice', async () => {
    const card = await prisma.card.create({
      data: { name: 'Nubank', brand: 'MASTERCARD', limitCents: 500000, closingDay: 1, dueDay: 8 },
    });
    await createPurchases(card.id, {
      description: 'Compra',
      totalCents: 10000,
      count: 1,
      purchaseDate: '2026-12-10',
    });
    const entry = await prisma.entry.findFirstOrThrow({ where: { cardId: card.id } });
    await prisma.entry.update({ where: { id: entry.id }, data: { paid: true } });

    await expect(
      createPurchases(card.id, {
        description: 'Outra',
        totalCents: 5000,
        count: 1,
        purchaseDate: '2026-12-10',
      }),
    ).rejects.toThrow(/já está paga/);
    const purchase = await prisma.cardPurchase.findFirstOrThrow({ where: { cardId: card.id } });
    await expect(deletePurchase(purchase.id, 'one')).rejects.toThrow(/já está paga/);
    expect((await prisma.entry.findUniqueOrThrow({ where: { id: entry.id } })).amountCents).toBe(10000);
  });
});

describe('vehicles', () => {
  it('adopts orphan records only when the first vehicle is created', async () => {
    await prisma.fuelEntry.create({
      data: { date: new Date('2026-12-01T12:00:00Z'), monthKey: '2026-12', amountCents: 5000 },
    });
    const first = await createVehicle({
      name: 'Carro',
      brand: 'X',
      model: 'Y',
      year: 2020,
      plate: null,
      currentKm: 1000,
    });
    expect((await prisma.fuelEntry.findFirstOrThrow()).vehicleId).toBe(first.id);
    expect((await listVehicles()).vehicles).toHaveLength(1);
  });
});

describe('range validation', () => {
  it('rejects impossible dates and huge ranges', () => {
    expect(rangeQuerySchema.safeParse({ from: '2025-02-31', to: '2025-03-01' }).success).toBe(false);
    expect(rangeQuerySchema.safeParse({ from: '0001-01-01', to: '9999-12-31' }).success).toBe(false);
    expect(rangeQuerySchema.safeParse({ from: '2026-12-10', to: '2026-12-01' }).success).toBe(false);
    expect(rangeQuerySchema.safeParse({ from: '2026-12-01', to: '2026-12-31' }).success).toBe(true);
  });
});

const projectInput = (overrides: Partial<Parameters<typeof createProject>[0]> = {}) => ({
  name: 'Projeto',
  description: null,
  color: '#3B82F6',
  status: 'ACTIVE' as const,
  startDate: null,
  dueDate: null,
  ...overrides,
});

describe('notes and links', () => {
  it('rewrites links in other notes when a note is renamed', async () => {
    const projectId = await createProject(projectInput());
    const target = (await createNote({ projectId, title: 'Ideias', content: '', pinned: false }))!;
    const source = (await createNote({
      projectId,
      title: 'Hub',
      content: 'veja [[Ideias]] e [[ideias|alias]] e [[Outra]]',
      pinned: false,
    }))!;

    await updateNote(target, { title: 'Brainstorm' });

    const rewritten = await prisma.note.findUniqueOrThrow({ where: { id: source } });
    expect(rewritten.content).toBe('veja [[Brainstorm]] e [[Brainstorm|alias]] e [[Outra]]');
    expect((await getNote(target))?.backlinks.map((link) => link.id)).toEqual([source]);
  });

  it('rejects duplicate titles in the same project but allows them across projects', async () => {
    const first = await createProject(projectInput({ name: 'A' }));
    const second = await createProject(projectInput({ name: 'B' }));
    await createNote({ projectId: first, title: 'Plano', content: '', pinned: false });
    await expect(
      createNote({ projectId: first, title: 'Plano', content: '', pinned: false }),
    ).rejects.toThrow(/mesmo título|esse título/);
    expect(await createNote({ projectId: second, title: 'Plano', content: '', pinned: false })).toBeTruthy();
    const other = (await createNote({ projectId: first, title: 'Outra', content: '', pinned: false }))!;
    await expect(updateNote(other, { title: 'Plano' })).rejects.toThrow(/esse título/);
  });

  it('builds a graph with cross-project links and ghost nodes', async () => {
    const first = await createProject(projectInput({ name: 'A' }));
    const second = await createProject(projectInput({ name: 'B' }));
    await createNote({ projectId: second, title: 'Externa', content: '', pinned: false });
    await createNote({
      projectId: first,
      title: 'Local',
      content: '[[Externa]] [[Futura]]',
      pinned: false,
    });
    const global = await getGraph(undefined, false);
    expect(global.nodes.filter((node) => node.type === 'ghost')).toHaveLength(1);
    expect(global.edges.filter((edge) => edge.kind === 'link')).toHaveLength(2);
    const scoped = await getGraph(first, false);
    expect(scoped.nodes.some((node) => node.label === 'Externa')).toBe(true);
    expect((await listNotes(first)).find((note) => note.title === 'Local')?.linkCount).toBe(1);
  });
});

describe('boards', () => {
  it('moves cards between columns, reindexes and tracks completion', async () => {
    const projectId = await createProject(projectInput());
    const boardId = (await prisma.board.findFirstOrThrow({ where: { projectId } })).id;
    const board = (await getBoard(boardId))!;
    const [todo, , done] = board.columns;
    const input = { description: null, priority: 4, dueDate: null, noteId: null, tagIds: [] };
    const a = (await createCard({ ...input, columnId: todo.id, title: 'A' }))!;
    const b = (await createCard({ ...input, columnId: todo.id, title: 'B' }))!;
    const c = (await createCard({ ...input, columnId: todo.id, title: 'C' }))!;

    await moveCard(c, todo.id, 0);
    expect((await getBoard(boardId))!.columns[0].cards.map((card) => card.id)).toEqual([c, a, b]);

    await moveCard(a, done.id, 0);
    const after = (await getBoard(boardId))!;
    expect(after.columns[0].cards.map((card) => card.id)).toEqual([c, b]);
    expect(after.columns[2].cards[0].doneAt).not.toBeNull();
    expect((await getProject(projectId))?.doneCardCount).toBe(1);
    expect((await getProject(projectId))?.progress).toBeCloseTo(1 / 3);

    await moveCard(a, todo.id, 1);
    expect((await prisma.boardCard.findUniqueOrThrow({ where: { id: a } })).doneAt).toBeNull();
  });

  it('keeps at least one column and sets doneAt when a column becomes the done column', async () => {
    const projectId = await createProject(projectInput());
    const boardId = (await prisma.board.findFirstOrThrow({ where: { projectId } })).id;
    const extra = (await createColumn(boardId, 'Revisão', false))!;
    const cardId = (await createCard({
      columnId: extra,
      title: 'X',
      description: null,
      priority: 4,
      dueDate: null,
      noteId: null,
      tagIds: [],
    }))!;
    await updateColumn(extra, { isDone: true });
    expect((await prisma.boardCard.findUniqueOrThrow({ where: { id: cardId } })).doneAt).not.toBeNull();

    const columns = (await getBoard(boardId))!.columns;
    for (const column of columns.slice(1)) await deleteColumn(column.id);
    await expect(deleteColumn(columns[0].id)).rejects.toThrow(/pelo menos uma coluna/);
  });

  it('rejects linking a note from another project to a card', async () => {
    const first = await createProject(projectInput({ name: 'A' }));
    const second = await createProject(projectInput({ name: 'B' }));
    const note = (await createNote({ projectId: second, title: 'N', content: '', pinned: false }))!;
    const boardId = (await prisma.board.findFirstOrThrow({ where: { projectId: first } })).id;
    const columnId = (await getBoard(boardId))!.columns[0].id;
    await expect(
      createCard({
        columnId,
        title: 'C',
        description: null,
        priority: 4,
        dueDate: null,
        noteId: note,
        tagIds: [],
      }),
    ).rejects.toThrow(/mesmo projeto/);
  });

  it('creates extra boards with default columns', async () => {
    const projectId = await createProject(projectInput());
    const boardId = (await createBoard(projectId, 'Sprint'))!;
    expect((await getBoard(boardId))!.columns.map((column) => column.isDone)).toEqual([false, false, true]);
  });
});

describe('projects', () => {
  it('cascades deletes to notes, boards and milestones and falls back to milestone progress', async () => {
    const projectId = await createProject(projectInput());
    await createNote({ projectId, title: 'Nota', content: '', pinned: false });
    const first = (await createMilestone({ projectId, title: 'M1', date: '2026-12-30', done: true }))!;
    await createMilestone({ projectId, title: 'M2', date: '2027-01-30', done: false });
    expect(first).toBeTruthy();
    const project = (await getProject(projectId))!;
    expect(project.progress).toBe(0.5);
    expect(project.nextMilestone?.title).toBe('M2');

    await deleteProject(projectId);
    expect(await prisma.note.count()).toBe(0);
    expect(await prisma.board.count()).toBe(0);
    expect(await prisma.milestone.count()).toBe(0);
  });

  it('reports completed cards and stalled projects', async () => {
    const projectId = await createProject(projectInput());
    const boardId = (await prisma.board.findFirstOrThrow({ where: { projectId } })).id;
    const columns = (await getBoard(boardId))!.columns;
    const cardId = (await createCard({
      columnId: columns[0].id,
      title: 'Feito',
      description: null,
      priority: 4,
      dueDate: null,
      noteId: null,
      tagIds: [],
    }))!;
    await moveCard(cardId, columns[2].id, 0);
    const today = todayISO();
    const report = await getReport(today, today);
    expect(report.completedCards).toBe(1);
    expect(report.weeks).toEqual([{ weekStart: today, count: 1 }]);
    expect(report.stalled).toHaveLength(0);

    const old = new Date(Date.now() - 40 * 86_400_000);
    await prisma.project.update({ where: { id: projectId }, data: { updatedAt: old } });
    await prisma.boardCard.updateMany({ data: { createdAt: old, doneAt: null } });
    const stale = await getReport(today, today);
    expect(stale.stalled.map((item) => item.id)).toEqual([projectId]);
  });
});

describe('vehicle taxes', () => {
  it('edits value and dates keeping paid installments, and refuses to drop a paid one', async () => {
    await createVehicle({
      name: 'Carro',
      brand: 'Marca',
      model: 'Modelo',
      year: 2020,
      plate: null,
      currentKm: 0,
    });
    await createVehicleTaxes({
      year: 2027,
      charges: [{ kind: 'IPVA', totalCents: 900, dates: ['2027-02-05', '2027-03-05', '2027-04-05'] }],
    });
    const [created] = await listVehicleTaxes();
    await updateEntry(created.installments[1].id, { paid: true });

    await expect(
      updateVehicleTax(created.id, { year: 2027, totalCents: 900, dates: ['2027-02-05'] }),
    ).rejects.toThrow(/reduzir/);

    await updateVehicleTax(created.id, {
      year: 2027,
      totalCents: 1000,
      dates: ['2027-02-10', '2027-03-10'],
    });
    const [updated] = await listVehicleTaxes();
    expect(updated.installments.map((e) => [e.amountCents, e.dueDate, e.paid])).toEqual([
      [500, '2027-02-10', false],
      [500, '2027-03-10', true],
    ]);
  });
});
