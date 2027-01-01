import { handle, json, notFound, parseBody } from '@/lib/http';
import { habitLogSchema } from '@/lib/validators';
import { logHabit } from '@/server/habits';

type Context = { params: Promise<{ id: string }> };

export const PUT = handle(async (request: Request, { params }: Context) => {
  const { day, done } = await parseBody(request, habitLogSchema);
  if (!(await logHabit((await params).id, day, done))) throw notFound('Hábito não encontrado');
  return json({ day, done });
});
