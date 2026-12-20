import { handle, json, notFound, parseBody } from '@/lib/http';
import { taskCompleteSchema } from '@/lib/validators';
import { setCompletion } from '@/server/todos';

export const PUT = handle(async (request: Request) => {
  const body = await parseBody(request, taskCompleteSchema);
  if (!(await setCompletion(body.taskId, body.day, body.done))) throw notFound('Tarefa não encontrada');
  return json({ ok: true });
});
