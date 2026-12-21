import { handle, json, notFound, parseBody } from '@/lib/http';
import { columnMoveSchema } from '@/lib/validators';
import { moveColumn } from '@/server/boards';

export const PUT = handle(async (request: Request) => {
  const body = await parseBody(request, columnMoveSchema);
  if (!(await moveColumn(body.columnId, body.index))) throw notFound('Coluna não encontrada');
  return json({ moved: true });
});
