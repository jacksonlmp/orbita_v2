import { handle, json, notFound, parseBody } from '@/lib/http';
import { listItemUpdateSchema } from '@/lib/validators';
import { deleteItem, getList, updateItem } from '@/server/lists';

type Context = { params: Promise<{ id: string }> };

const missing = () => notFound('Item não encontrado');

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, listItemUpdateSchema);
  const listId = await updateItem(id, body);
  if (!listId) throw missing();
  return json(await getList(listId));
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  if (!(await deleteItem((await params).id))) throw missing();
  return json({ deleted: true });
});
