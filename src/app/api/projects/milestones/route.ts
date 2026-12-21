import { handle, json, notFound, parseBody } from '@/lib/http';
import { milestoneSchema } from '@/lib/validators';
import { createMilestone, listMilestones } from '@/server/projects';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const projectId = new URL(request.url).searchParams.get('projectId') ?? undefined;
  return json(await listMilestones(projectId));
});

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, milestoneSchema);
  const id = await createMilestone(body);
  if (!id) throw notFound('Projeto não encontrado');
  return json({ id }, 201);
});
