import type { BoardCard, BoardColumn, Tag } from '@prisma/client';
import { moveInList } from '@/domain/projects/ordering';
import { isPastDue } from '@/domain/projects/progress';
import { todayISO } from '@/lib/dates';
import { prisma } from '@/lib/db';
import { badRequest } from '@/lib/http';
import type { BoardCardDTO, BoardDTO, BoardSummaryDTO, CardInput } from '@/types/projects';
import { toTagDTO } from './todos';

type CardRow = BoardCard & { tags: Tag[]; note: { title: string } | null };
type ColumnRow = BoardColumn & { cards: CardRow[] };

const cardInclude = { tags: true, note: { select: { title: true } } } as const;

function toCardDTO(card: CardRow, isDone: boolean, today: string): BoardCardDTO {
  return {
    id: card.id,
    columnId: card.columnId,
    title: card.title,
    description: card.description,
    priority: card.priority,
    dueDate: card.dueDate,
    noteId: card.noteId,
    noteTitle: card.note?.title ?? null,
    tags: card.tags.map(toTagDTO),
    doneAt: card.doneAt,
    overdue: isPastDue(card.dueDate, today, isDone),
  };
}

export async function listBoards(projectId: string): Promise<BoardSummaryDTO[]> {
  const boards = await prisma.board.findMany({
    where: { projectId },
    orderBy: { position: 'asc' },
    include: { columns: { select: { _count: { select: { cards: true } } } } },
  });
  return boards.map((board) => ({
    id: board.id,
    projectId: board.projectId,
    name: board.name,
    cardCount: board.columns.reduce((sum, column) => sum + column._count.cards, 0),
  }));
}

export async function getBoard(id: string): Promise<BoardDTO | null> {
  const board = await prisma.board.findUnique({
    where: { id },
    include: {
      columns: {
        orderBy: { position: 'asc' },
        include: { cards: { orderBy: { position: 'asc' }, include: cardInclude } },
      },
    },
  });
  if (!board) return null;
  const today = todayISO();
  return {
    id: board.id,
    projectId: board.projectId,
    name: board.name,
    columns: (board.columns as ColumnRow[]).map((column) => ({
      id: column.id,
      name: column.name,
      isDone: column.isDone,
      cards: column.cards.map((card) => toCardDTO(card, column.isDone, today)),
    })),
  };
}

export async function createBoard(projectId: string, name: string): Promise<string | null> {
  if (!(await prisma.project.findUnique({ where: { id: projectId } }))) return null;
  const position = await prisma.board.count({ where: { projectId } });
  const board = await prisma.board.create({
    data: {
      projectId,
      name,
      position,
      columns: {
        create: [
          { name: 'A fazer', position: 0 },
          { name: 'Em andamento', position: 1 },
          { name: 'Concluído', position: 2, isDone: true },
        ],
      },
    },
  });
  return board.id;
}

export async function renameBoard(id: string, name: string): Promise<boolean> {
  if (!(await prisma.board.findUnique({ where: { id } }))) return false;
  await prisma.board.update({ where: { id }, data: { name } });
  return true;
}

export async function deleteBoard(id: string): Promise<boolean> {
  if (!(await prisma.board.findUnique({ where: { id } }))) return false;
  await prisma.board.delete({ where: { id } });
  return true;
}

export async function createColumn(boardId: string, name: string, isDone: boolean): Promise<string | null> {
  if (!(await prisma.board.findUnique({ where: { id: boardId } }))) return null;
  const position = await prisma.boardColumn.count({ where: { boardId } });
  return (await prisma.boardColumn.create({ data: { boardId, name, isDone, position } })).id;
}

export async function updateColumn(id: string, input: { name?: string; isDone?: boolean }): Promise<boolean> {
  const column = await prisma.boardColumn.findUnique({ where: { id } });
  if (!column) return false;
  await prisma.$transaction(async (tx) => {
    await tx.boardColumn.update({ where: { id }, data: input });
    if (input.isDone === true && !column.isDone) {
      await tx.boardCard.updateMany({ where: { columnId: id, doneAt: null }, data: { doneAt: todayISO() } });
    }
    if (input.isDone === false && column.isDone) {
      await tx.boardCard.updateMany({ where: { columnId: id }, data: { doneAt: null } });
    }
  });
  return true;
}

export async function deleteColumn(id: string): Promise<boolean> {
  const column = await prisma.boardColumn.findUnique({ where: { id } });
  if (!column) return false;
  if ((await prisma.boardColumn.count({ where: { boardId: column.boardId } })) <= 1) {
    throw badRequest('O quadro precisa ter pelo menos uma coluna');
  }
  await prisma.$transaction(async (tx) => {
    await tx.boardColumn.delete({ where: { id } });
    const rest = await tx.boardColumn.findMany({
      where: { boardId: column.boardId },
      orderBy: { position: 'asc' },
    });
    for (const [index, item] of rest.entries()) {
      await tx.boardColumn.update({ where: { id: item.id }, data: { position: index } });
    }
  });
  return true;
}

export async function moveColumn(id: string, index: number): Promise<boolean> {
  const column = await prisma.boardColumn.findUnique({ where: { id } });
  if (!column) return false;
  const siblings = await prisma.boardColumn.findMany({
    where: { boardId: column.boardId },
    orderBy: { position: 'asc' },
  });
  const order = moveInList(
    siblings.map((item) => item.id),
    id,
    index,
  );
  await prisma.$transaction(
    order.map((columnId, position) =>
      prisma.boardColumn.update({ where: { id: columnId }, data: { position } }),
    ),
  );
  return true;
}

async function assertNoteInBoard(noteId: string | null, boardId: string) {
  if (!noteId) return;
  const [note, board] = await Promise.all([
    prisma.note.findUnique({ where: { id: noteId } }),
    prisma.board.findUnique({ where: { id: boardId } }),
  ]);
  if (!note || !board || note.projectId !== board.projectId) {
    throw badRequest('A nota vinculada precisa ser do mesmo projeto do quadro');
  }
}

export async function createCard(input: CardInput): Promise<string | null> {
  const column = await prisma.boardColumn.findUnique({ where: { id: input.columnId } });
  if (!column) return null;
  await assertNoteInBoard(input.noteId, column.boardId);
  const position = await prisma.boardCard.count({ where: { columnId: input.columnId } });
  const card = await prisma.boardCard.create({
    data: {
      columnId: input.columnId,
      title: input.title,
      description: input.description,
      priority: input.priority,
      dueDate: input.dueDate,
      noteId: input.noteId,
      position,
      doneAt: column.isDone ? todayISO() : null,
      tags: { connect: input.tagIds.map((id) => ({ id })) },
    },
  });
  return card.id;
}

export async function updateCard(id: string, input: Partial<Omit<CardInput, 'columnId'>>): Promise<boolean> {
  const card = await prisma.boardCard.findUnique({ where: { id }, include: { column: true } });
  if (!card) return false;
  if (input.noteId !== undefined) await assertNoteInBoard(input.noteId, card.column.boardId);
  const { tagIds, ...rest } = input;
  await prisma.boardCard.update({
    where: { id },
    data: { ...rest, tags: tagIds ? { set: tagIds.map((tagId) => ({ id: tagId })) } : undefined },
  });
  return true;
}

export async function deleteCard(id: string): Promise<boolean> {
  const card = await prisma.boardCard.findUnique({ where: { id } });
  if (!card) return false;
  await prisma.$transaction(async (tx) => {
    await tx.boardCard.delete({ where: { id } });
    const rest = await tx.boardCard.findMany({
      where: { columnId: card.columnId },
      orderBy: { position: 'asc' },
    });
    for (const [index, item] of rest.entries()) {
      await tx.boardCard.update({ where: { id: item.id }, data: { position: index } });
    }
  });
  return true;
}

export async function moveCard(cardId: string, columnId: string, index: number): Promise<boolean> {
  const card = await prisma.boardCard.findUnique({ where: { id: cardId }, include: { column: true } });
  const target = await prisma.boardColumn.findUnique({ where: { id: columnId } });
  if (!card || !target) return false;
  if (card.column.boardId !== target.boardId)
    throw badRequest('O cartão só pode mover dentro do mesmo quadro');

  await prisma.$transaction(async (tx) => {
    const targetCards = await tx.boardCard.findMany({ where: { columnId }, orderBy: { position: 'asc' } });
    const order = moveInList(
      targetCards.map((item) => item.id),
      cardId,
      index,
    );
    const doneAt = target.isDone ? (card.column.isDone && card.doneAt ? card.doneAt : todayISO()) : null;
    await tx.boardCard.update({ where: { id: cardId }, data: { columnId, doneAt } });
    for (const [position, id] of order.entries()) {
      await tx.boardCard.update({ where: { id }, data: { position } });
    }
    if (card.columnId !== columnId) {
      const source = await tx.boardCard.findMany({
        where: { columnId: card.columnId },
        orderBy: { position: 'asc' },
      });
      for (const [position, item] of source.entries()) {
        await tx.boardCard.update({ where: { id: item.id }, data: { position } });
      }
    }
  });
  return true;
}
