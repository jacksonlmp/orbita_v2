import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/db';
import { addItem, copyList, createList, deleteItem, getList, resetList, updateItem } from '../lists';

const session = vi.hoisted(() => ({ userId: 'lists-user' }));

vi.mock('../context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../context')>()),
  currentUserId: () => session.userId,
}));

beforeAll(async () => {
  for (const id of ['lists-user', 'lists-other']) {
    await prisma.user.upsert({
      where: { id },
      update: {},
      create: { id, name: id, email: `${id}@orbita.local`, passwordHash: 'x' },
    });
  }
});

beforeEach(async () => {
  session.userId = 'lists-user';
  await prisma.list.deleteMany();
});

const course = () => createList({ name: 'Curso IA', type: 'STUDY', color: '#3B82F6', dueDate: null });

const read = async (id: string) => (await getList(id))!;

describe('lists', () => {
  it('completes the parent when every subitem is checked and checks them all from the parent', async () => {
    const id = await course();
    const parent = (await addItem(id, { title: 'Introdução a agentes' }))!;
    const first = (await addItem(id, { title: 'O que são Agentes', parentId: parent }))!;
    const second = (await addItem(id, { title: 'Como usar Agentes', parentId: parent }))!;

    await updateItem(first, { done: true });
    expect((await read(id)).progress).toEqual({ done: 1, total: 2, percent: 50 });
    expect((await read(id)).items[0].done).toBe(false);
    await updateItem(second, { done: true });
    expect((await read(id)).items[0].done).toBe(true);
    await updateItem(parent, { done: false });
    expect((await read(id)).progress.done).toBe(0);
    await updateItem(parent, { done: true });
    expect((await read(id)).progress.percent).toBe(100);
    await expect(addItem(id, { title: 'Terceiro nível', parentId: first })).rejects.toThrow(/subitem/);
    await deleteItem(parent);
    expect((await read(id)).progress.total).toBe(0);
  });

  it('counts progress towards a numeric goal', async () => {
    const id = await course();
    const books = (await addItem(id, { title: 'Ler livros', target: 12 }))!;
    await updateItem(books, { current: 3 });
    expect((await read(id)).progress).toEqual({ done: 0, total: 1, percent: 25 });
    await updateItem(books, { current: 20 });
    expect((await read(id)).items[0]).toMatchObject({ current: 12, done: true });
    await resetList(id);
    expect((await read(id)).items[0]).toMatchObject({ current: 0, done: false });
  });

  it('records when each item was completed and copies a list unchecked', async () => {
    const id = await course();
    const parent = (await addItem(id, { title: 'Módulo' }))!;
    const first = (await addItem(id, { title: 'Aula 1', parentId: parent }))!;
    await addItem(id, { title: 'Aula 2', parentId: parent });
    const dateOf = async (item: string) =>
      (await prisma.listItem.findUniqueOrThrow({ where: { id: item } })).doneAt;

    await updateItem(first, { done: true });
    const completedAt = await dateOf(first);
    expect(completedAt).toBeInstanceOf(Date);
    expect((await read(id)).next).toEqual({ title: 'Aula 2', group: 'Módulo' });
    await updateItem(parent, { done: true });
    expect(await dateOf(first)).toEqual(completedAt);
    expect(await prisma.listItem.count({ where: { listId: id, doneAt: { not: null } } })).toBe(2);

    const copy = await read((await copyList(id))!);
    expect(copy.name).toBe('Curso IA (cópia)');
    expect(copy.items[0].children.map((item) => item.title)).toEqual(['Aula 1', 'Aula 2']);
    expect(copy.progress).toMatchObject({ done: 0, total: 2 });
    await resetList(id);
    expect(await dateOf(first)).toBeNull();
  });

  it('reorders items', async () => {
    const id = await course();
    await addItem(id, { title: 'A' });
    const b = (await addItem(id, { title: 'B' }))!;
    await updateItem(b, { move: 'up' });
    expect((await read(id)).items.map((item) => item.title)).toEqual(['B', 'A']);
  });

  it('keeps lists private to their owner', async () => {
    const id = await course();
    session.userId = 'lists-other';
    expect(await getList(id)).toBeNull();
    expect(await addItem(id, { title: 'Invasor' })).toBeNull();
  });
});
