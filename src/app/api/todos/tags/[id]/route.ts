import { handle, json, notFound } from '@/lib/http';
import { deleteTag } from '@/server/todos';

type Context = { params: Promise<{ id: string }> };

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteTag(id))) throw notFound('Etiqueta não encontrada');
  return json({ deleted: true });
});
