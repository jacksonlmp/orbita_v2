import { handle, json, parseBody } from '@/lib/http';
import { projectSchema } from '@/lib/validators';
import { createProject, listProjects } from '@/server/projects';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listProjects()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, projectSchema);
  return json({ id: await createProject(body) }, 201);
});
