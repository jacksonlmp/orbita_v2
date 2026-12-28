import { handle, json, parseBody } from '@/lib/http';
import { reserveSchema } from '@/lib/validators';
import { deleteReserve, updateReserve } from '@/server/reserves';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, reserveSchema);
  return json(await updateReserve(id, body));
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  await deleteReserve(id);
  return json({ deleted: true });
});
