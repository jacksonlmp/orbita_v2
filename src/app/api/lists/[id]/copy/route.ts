import { handle, json, notFound } from '@/lib/http';
import { copyList, getList } from '@/server/lists';

type Context = { params: Promise<{ id: string }> };

export const POST = handle(async (_request: Request, { params }: Context) => {
  const id = await copyList((await params).id);
  if (!id) throw notFound('Lista não encontrada');
  return json(await getList(id), 201);
});
