import { handle, json, notFound, parseBody } from '@/lib/http';
import { noteCreateSchema } from '@/lib/validators';
import { createNote, listNotes } from '@/server/notes';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const projectId = new URL(request.url).searchParams.get('projectId') ?? undefined;
  return json(await listNotes(projectId));
});

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, noteCreateSchema);
  const id = await createNote(body);
  if (!id) throw notFound('Projeto não encontrado');
  return json({ id }, 201);
});
