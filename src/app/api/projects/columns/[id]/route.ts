import { handle, json, notFound, parseBody } from '@/lib/http';
import { columnUpdateSchema } from '@/lib/validators';
import { deleteColumn, updateColumn } from '@/server/boards';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, columnUpdateSchema);
  if (!(await updateColumn(id, body))) throw notFound('Coluna não encontrada');
  return json({ id });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteColumn(id))) throw notFound('Coluna não encontrada');
  return json({ deleted: true });
});
