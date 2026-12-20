import { handle, json, notFound, parseBody } from '@/lib/http';
import { cardPurchaseSchema } from '@/lib/validators';
import { createPurchases } from '@/server/cards';

type Context = { params: Promise<{ id: string }> };

export const POST = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, cardPurchaseSchema);
  const created = await createPurchases(id, body);
  if (created === 0) throw notFound('Cartão não encontrado');
  return json({ created }, 201);
});
