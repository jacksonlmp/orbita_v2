import { handle, json, notFound, parseBody } from '@/lib/http';
import { columnCreateSchema } from '@/lib/validators';
import { createColumn } from '@/server/boards';

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, columnCreateSchema);
  const id = await createColumn(body.boardId, body.name, body.isDone);
  if (!id) throw notFound('Quadro não encontrado');
  return json({ id }, 201);
});
