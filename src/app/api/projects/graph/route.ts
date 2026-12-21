import { handle, json } from '@/lib/http';
import { getGraph } from '@/server/notes';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  return json(await getGraph(params.get('projectId') ?? undefined, params.get('cards') === '1'));
});
