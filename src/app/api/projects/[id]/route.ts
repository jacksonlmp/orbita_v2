import { handle, json, notFound, parseBody } from '@/lib/http';
import { projectSchema } from '@/lib/validators';
import { deleteProject, getProject, updateProject } from '@/server/projects';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

export const GET = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) throw notFound('Projeto não encontrado');
  return json(project);
});

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, projectSchema);
  if (!(await updateProject(id, body))) throw notFound('Projeto não encontrado');
  return json({ id });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteProject(id))) throw notFound('Projeto não encontrado');
  return json({ deleted: true });
});
