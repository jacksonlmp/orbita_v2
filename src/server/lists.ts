import type { List, ListItem } from '@prisma/client';
import { buildTree, nextStep, progressOf } from '@/domain/lists/progress';
import { toISODate } from '@/lib/dates';
import { prisma } from '@/lib/db';
import { badRequest } from '@/lib/errors';
import type { ListDetailDTO, ListDTO, ListType } from '@/types/lists';

interface ListInput {
  name: string;
  type: ListType;
  color: string;
  dueDate: string | null;
}

interface ItemInput {
  title: string;
  parentId?: string | null;
  quantity?: string | null;
  target?: number | null;
}

export interface ItemUpdate {
  title?: string;
  quantity?: string | null;
  target?: number | null;
  current?: number;
  done?: boolean;
  move?: 'up' | 'down';
}

function toDetail(list: List & { items: ListItem[] }): ListDetailDTO {
  const items = buildTree(list.items);
  return {
    id: list.id,
    name: list.name,
    type: list.type as ListType,
    color: list.color,
    dueDate: list.dueDate,
    createdDay: toISODate(list.createdAt),
    progress: progressOf(items),
    next: nextStep(items),
    items,
  };
}

const toSummary = (list: ListDetailDTO): ListDTO => ({
  id: list.id,
  name: list.name,
  type: list.type,
  color: list.color,
  dueDate: list.dueDate,
  createdDay: list.createdDay,
  progress: list.progress,
  next: list.next,
});

export async function listLists(): Promise<ListDTO[]> {
  const lists = await prisma.list.findMany({ include: { items: true }, orderBy: { createdAt: 'asc' } });
  return lists.map((list) => toSummary(toDetail(list)));
}

export async function getList(id: string): Promise<ListDetailDTO | null> {
  const list = await prisma.list.findUnique({ where: { id }, include: { items: true } });
  return list ? toDetail(list) : null;
}

export async function createList(input: ListInput): Promise<string> {
  const list = await prisma.list.create({ data: input });
  return list.id;
}

export async function updateList(id: string, input: ListInput): Promise<boolean> {
  if (!(await prisma.list.findUnique({ where: { id } }))) return false;
  await prisma.list.update({ where: { id }, data: input });
  return true;
}

export async function deleteList(id: string): Promise<boolean> {
  if (!(await prisma.list.findUnique({ where: { id } }))) return false;
  await prisma.list.delete({ where: { id } });
  return true;
}

export async function resetList(id: string): Promise<boolean> {
  if (!(await prisma.list.findUnique({ where: { id } }))) return false;
  await prisma.listItem.updateMany({
    where: { listId: id },
    data: { done: false, doneAt: null, current: 0 },
  });
  return true;
}

export async function copyList(id: string): Promise<string | null> {
  const source = await prisma.list.findUnique({ where: { id }, include: { items: true } });
  if (!source) return null;
  const { name, type, color } = source;
  const copy = await prisma.list.create({
    data: { name: `${name.slice(0, 72)} (cópia)`, type, color, dueDate: null },
  });
  const ids = new Map<string, string>();
  const parentsFirst = [...source.items].sort((a, b) => Number(!!a.parentId) - Number(!!b.parentId));
  for (const item of parentsFirst) {
    const created = await prisma.listItem.create({
      data: {
        listId: copy.id,
        parentId: item.parentId ? ids.get(item.parentId) : null,
        title: item.title,
        quantity: item.quantity,
        target: item.target,
        position: item.position,
      },
    });
    ids.set(item.id, created.id);
  }
  return copy.id;
}

export async function addItem(listId: string, input: ItemInput): Promise<string | null> {
  if (!(await prisma.list.findUnique({ where: { id: listId } }))) return null;
  const parentId = input.parentId ?? null;
  if (parentId) {
    const parent = await prisma.listItem.findFirst({ where: { id: parentId, listId } });
    if (!parent) throw badRequest('O item principal não foi encontrado nesta lista');
    if (parent.parentId) throw badRequest('Um subitem não pode ter outros subitens');
    await prisma.listItem.update({
      where: { id: parentId },
      data: { done: false, doneAt: null, target: null, current: 0 },
    });
  }
  const last = await prisma.listItem.findFirst({
    where: { listId, parentId },
    orderBy: { position: 'desc' },
  });
  const item = await prisma.listItem.create({
    data: {
      listId,
      parentId,
      title: input.title,
      quantity: input.quantity || null,
      target: input.target ?? null,
      position: (last?.position ?? -1) + 1,
    },
  });
  return item.id;
}

async function moveItem(item: ListItem, direction: 'up' | 'down') {
  const siblings = await prisma.listItem.findMany({
    where: { listId: item.listId, parentId: item.parentId },
    orderBy: { position: 'asc' },
  });
  const index = siblings.findIndex((sibling) => sibling.id === item.id);
  const other = siblings[direction === 'up' ? index - 1 : index + 1];
  if (!other) return;
  await prisma.$transaction([
    prisma.listItem.update({ where: { id: item.id }, data: { position: other.position } }),
    prisma.listItem.update({ where: { id: other.id }, data: { position: item.position } }),
  ]);
}

export async function updateItem(id: string, input: ItemUpdate): Promise<string | null> {
  const item = await prisma.listItem.findUnique({ where: { id } });
  if (!item) return null;
  if (input.move) await moveItem(item, input.move);

  const hasChildren = (await prisma.listItem.count({ where: { parentId: id } })) > 0;
  const target = hasChildren ? null : input.target === undefined ? item.target : input.target;
  let current = input.current ?? item.current;
  let done = input.done ?? item.done;
  if (target) {
    if (input.done !== undefined) current = input.done ? target : 0;
    current = Math.min(Math.max(current, 0), target);
    done = current >= target;
  } else {
    current = 0;
  }

  await prisma.listItem.update({
    where: { id },
    data: {
      title: input.title,
      quantity: input.quantity === undefined ? undefined : input.quantity || null,
      target,
      current,
      done,
      doneAt: done && !hasChildren ? (item.doneAt ?? new Date()) : null,
    },
  });
  if (hasChildren && input.done !== undefined) await setChildren(id, input.done);
  return item.listId;
}

async function setChildren(parentId: string, done: boolean) {
  if (!done) {
    await prisma.listItem.updateMany({ where: { parentId }, data: { done, doneAt: null, current: 0 } });
    return;
  }
  const pending = await prisma.listItem.findMany({ where: { parentId, done: false } });
  for (const child of pending) {
    await prisma.listItem.update({
      where: { id: child.id },
      data: { done, doneAt: new Date(), current: child.target ?? 0 },
    });
  }
}

export async function deleteItem(id: string): Promise<boolean> {
  if (!(await prisma.listItem.findUnique({ where: { id } }))) return false;
  await prisma.listItem.delete({ where: { id } });
  return true;
}
