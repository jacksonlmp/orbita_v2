import { badRequest, handle, json, notFound, parseBody } from '@/lib/http';
import { boardCreateSchema } from '@/lib/validators';
import { createBoard, listBoards } from '@/server/boards';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const projectId = new URL(request.url).searchParams.get('projectId');
  if (!projectId) throw badRequest('Informe o projeto');
  return json(await listBoards(projectId));
});

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, boardCreateSchema);
  const id = await createBoard(body.projectId, body.name);
  if (!id) throw notFound('Projeto não encontrado');
  return json({ id }, 201);
});
