import type { Note } from '@prisma/client';
import { buildGraph } from '@/domain/projects/graph';
import {
  extractWikiLinks,
  renameLinks,
  resolveLink,
  snippetOf,
  type LinkableNote,
} from '@/domain/projects/links';
import { prisma } from '@/lib/db';
import { HttpError } from '@/lib/http';
import type { GraphDTO, NoteDetailDTO, NoteInput, NoteListItemDTO } from '@/types/projects';

const duplicateTitle = () => new HttpError(409, 'Já existe uma nota com esse título neste projeto');

const toLinkable = (note: Note): LinkableNote => ({
  id: note.id,
  projectId: note.projectId,
  title: note.title,
  createdAt: note.createdAt.getTime(),
});

export async function listNotes(projectId?: string): Promise<NoteListItemDTO[]> {
  const all = await prisma.note.findMany();
  const linkable = all.map(toLinkable);
  return all
    .filter((note) => !projectId || note.projectId === projectId)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.getTime() - a.updatedAt.getTime())
    .map((note) => ({
      id: note.id,
      projectId: note.projectId,
      title: note.title,
      pinned: note.pinned,
      snippet: snippetOf(note.content),
      linkCount: extractWikiLinks(note.content).filter((link) =>
        resolveLink(link.title, linkable, note.projectId),
      ).length,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
    }));
}

export async function getNote(id: string): Promise<NoteDetailDTO | null> {
  const all = await prisma.note.findMany();
  const note = all.find((item) => item.id === id);
  if (!note) return null;
  const linkable = all.map(toLinkable);
  const backlinks = all
    .filter((other) => other.id !== id)
    .filter((other) =>
      extractWikiLinks(other.content).some(
        (link) => resolveLink(link.title, linkable, other.projectId)?.id === id,
      ),
    )
    .map((other) => ({ id: other.id, title: other.title, projectId: other.projectId }));
  return {
    id: note.id,
    projectId: note.projectId,
    title: note.title,
    content: note.content,
    pinned: note.pinned,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
    backlinks,
    outgoing: extractWikiLinks(note.content).map((link) => ({
      title: link.title,
      noteId: resolveLink(link.title, linkable, note.projectId)?.id ?? null,
    })),
  };
}

export async function createNote(input: NoteInput): Promise<string | null> {
  if (!(await prisma.project.findUnique({ where: { id: input.projectId } }))) return null;
  const existing = await prisma.note.findUnique({
    where: { projectId_title: { projectId: input.projectId, title: input.title } },
  });
  if (existing) throw duplicateTitle();
  return (await prisma.note.create({ data: input })).id;
}

export async function updateNote(
  id: string,
  input: { title?: string; content?: string; pinned?: boolean },
): Promise<boolean> {
  const note = await prisma.note.findUnique({ where: { id } });
  if (!note) return false;
  const renamed = input.title !== undefined && input.title !== note.title;
  if (renamed) {
    const clash = await prisma.note.findUnique({
      where: { projectId_title: { projectId: note.projectId, title: input.title! } },
    });
    if (clash && clash.id !== id) throw duplicateTitle();
  }
  await prisma.$transaction(async (tx) => {
    if (renamed) {
      const all = await tx.note.findMany();
      const linkable = all.map(toLinkable);
      for (const other of all) {
        if (other.id === id) continue;
        const points = resolveLink(note.title, linkable, other.projectId)?.id === id;
        if (!points) continue;
        const rewritten = renameLinks(other.content, note.title, input.title!);
        if (rewritten !== other.content) {
          await tx.note.update({ where: { id: other.id }, data: { content: rewritten } });
        }
      }
    }
    await tx.note.update({
      where: { id },
      data: {
        title: input.title,
        content:
          input.content !== undefined && renamed
            ? renameLinks(input.content, note.title, input.title!)
            : input.content,
        pinned: input.pinned,
      },
    });
  });
  return true;
}

export async function deleteNote(id: string): Promise<boolean> {
  if (!(await prisma.note.findUnique({ where: { id } }))) return false;
  await prisma.note.delete({ where: { id } });
  return true;
}

export async function getGraph(projectId: string | undefined, includeCards: boolean): Promise<GraphDTO> {
  const [projects, notes, cards] = await Promise.all([
    prisma.project.findMany({ select: { id: true, name: true, color: true, status: true } }),
    prisma.note.findMany(),
    includeCards
      ? prisma.boardCard.findMany({
          select: {
            id: true,
            title: true,
            noteId: true,
            column: { select: { board: { select: { projectId: true } } } },
          },
        })
      : Promise.resolve([]),
  ]);
  return buildGraph({
    projects: projects.filter((project) => project.status !== 'ARCHIVED' || project.id === projectId),
    notes: notes.map((note) => ({ ...toLinkable(note), content: note.content })),
    cards: cards.map((card) => ({
      id: card.id,
      title: card.title,
      noteId: card.noteId,
      projectId: card.column.board.projectId,
    })),
    includeCards,
    projectId,
  });
}
