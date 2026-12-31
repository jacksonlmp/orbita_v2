import { handle, json, parseBody } from '@/lib/http';
import { listSchema } from '@/lib/validators';
import { createList, getList, listLists } from '@/server/lists';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listLists()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, listSchema);
  return json(await getList(await createList(body)), 201);
});
