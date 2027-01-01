import { handle, json, notFound, parseBody } from '@/lib/http';
import { habitSchema } from '@/lib/validators';
import { deleteHabit, updateHabit } from '@/server/habits';

type Context = { params: Promise<{ id: string }> };

const missing = () => notFound('Hábito não encontrado');

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, habitSchema);
  if (!(await updateHabit(id, body))) throw missing();
  return json({ id });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  if (!(await deleteHabit((await params).id))) throw missing();
  return json({ deleted: true });
});
