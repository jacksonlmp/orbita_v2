import { handle, json, notFound, parseBody } from '@/lib/http';
import { cardUpdateSchema } from '@/lib/validators';
import { deleteCard, updateCard } from '@/server/boards';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, cardUpdateSchema);
  if (!(await updateCard(id, body))) throw notFound('Cartão não encontrado');
  return json({ id });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteCard(id))) throw notFound('Cartão não encontrado');
  return json({ deleted: true });
});
