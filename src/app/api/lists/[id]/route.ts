import { handle, json, notFound, parseBody } from '@/lib/http';
import { listSchema } from '@/lib/validators';
import { deleteList, getList, updateList } from '@/server/lists';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

const missing = () => notFound('Lista não encontrada');

export const GET = handle(async (_request: Request, { params }: Context) => {
  const list = await getList((await params).id);
  if (!list) throw missing();
  return json(list);
});

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, listSchema);
  if (!(await updateList(id, body))) throw missing();
  return json(await getList(id));
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  if (!(await deleteList((await params).id))) throw missing();
  return json({ deleted: true });
});
