import { handle, json, notFound, parseBody } from '@/lib/http';
import { cardMoveSchema } from '@/lib/validators';
import { moveCard } from '@/server/boards';

export const PUT = handle(async (request: Request) => {
  const body = await parseBody(request, cardMoveSchema);
  if (!(await moveCard(body.cardId, body.columnId, body.index)))
    throw notFound('Cartão ou coluna não encontrado');
  return json({ moved: true });
});
