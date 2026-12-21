import { handle, json, notFound, parseBody } from '@/lib/http';
import { boardUpdateSchema } from '@/lib/validators';
import { deleteBoard, getBoard, renameBoard } from '@/server/boards';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

export const GET = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  const board = await getBoard(id);
  if (!board) throw notFound('Quadro não encontrado');
  return json(board);
});

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, boardUpdateSchema);
  if (!(await renameBoard(id, body.name))) throw notFound('Quadro não encontrado');
  return json({ id });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteBoard(id))) throw notFound('Quadro não encontrado');
  return json({ deleted: true });
});
