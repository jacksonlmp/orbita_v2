import { handle, json, parseBody } from '@/lib/http';
import { reserveSchema } from '@/lib/validators';
import { createReserve, listReserves } from '@/server/reserves';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listReserves()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, reserveSchema);
  return json(await createReserve(body), 201);
});
