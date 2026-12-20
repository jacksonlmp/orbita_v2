import { handle, json } from '@/lib/http';
import { getUpcoming } from '@/server/finance';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const limit = Number(new URL(request.url).searchParams.get('limit') ?? 5);
  return json(await getUpcoming(Number.isInteger(limit) && limit > 0 && limit <= 50 ? limit : 5));
});
