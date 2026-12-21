import { handle, json, notFound, parseBody } from '@/lib/http';
import { noteUpdateSchema } from '@/lib/validators';
import { deleteNote, getNote, updateNote } from '@/server/notes';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

export const GET = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  const note = await getNote(id);
  if (!note) throw notFound('Nota não encontrada');
  return json(note);
});

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, noteUpdateSchema);
  if (!(await updateNote(id, body))) throw notFound('Nota não encontrada');
  return json({ id });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteNote(id))) throw notFound('Nota não encontrada');
  return json({ deleted: true });
});
