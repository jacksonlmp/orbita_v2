import { badRequest, handle, json, notFound, parseBody } from '@/lib/http';
import { taskMoveSchema, taskSchema } from '@/lib/validators';
import { deleteTask, moveTask, updateTask } from '@/server/todos';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const raw = await request
    .clone()
    .json()
    .catch(() => {
      throw badRequest('Corpo da requisição inválido');
    });
  if (raw && typeof raw === 'object' && Object.keys(raw).length === 1 && 'date' in raw) {
    const body = await parseBody(request, taskMoveSchema);
    if (!(await moveTask(id, body.date))) throw notFound('Tarefa não encontrada');
    return json({ id });
  }
  const body = await parseBody(request, taskSchema);
  if (!(await updateTask(id, body))) throw notFound('Tarefa não encontrada');
  return json({ id });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteTask(id))) throw notFound('Tarefa não encontrada');
  return json({ deleted: true });
});
