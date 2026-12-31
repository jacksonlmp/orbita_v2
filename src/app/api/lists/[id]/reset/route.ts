import { handle, json, notFound } from '@/lib/http';
import { getList, resetList } from '@/server/lists';

type Context = { params: Promise<{ id: string }> };

export const POST = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await resetList(id))) throw notFound('Lista não encontrada');
  return json(await getList(id));
});
