import { handle, json, notFound, parseBody } from '@/lib/http';
import { cardCreateSchema } from '@/lib/validators';
import { createCard } from '@/server/boards';

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, cardCreateSchema);
  const id = await createCard(body);
  if (!id) throw notFound('Coluna não encontrada');
  return json({ id }, 201);
});
