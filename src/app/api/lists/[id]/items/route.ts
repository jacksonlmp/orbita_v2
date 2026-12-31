import { handle, json, notFound, parseBody } from '@/lib/http';
import { listItemSchema } from '@/lib/validators';
import { addItem, getList } from '@/server/lists';

type Context = { params: Promise<{ id: string }> };

export const POST = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, listItemSchema);
  if (!(await addItem(id, body))) throw notFound('Lista não encontrada');
  return json(await getList(id), 201);
});
