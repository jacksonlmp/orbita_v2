import { handle, json, parseBody } from '@/lib/http';
import { taskSchema } from '@/lib/validators';
import { createTask } from '@/server/todos';

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, taskSchema);
  return json({ id: await createTask(body) }, 201);
});
