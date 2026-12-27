import { handle, json, notFound, parseBody } from '@/lib/http';
import { milestoneUpdateSchema } from '@/lib/validators';
import { deleteMilestone, updateMilestone } from '@/server/projects';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, milestoneUpdateSchema);
  if (!(await updateMilestone(id, body))) throw notFound('Marco não encontrado');
  return json({ id });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteMilestone(id))) throw notFound('Marco não encontrado');
  return json({ deleted: true });
});
