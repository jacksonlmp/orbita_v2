import { handle, json } from '@/lib/http';
import { listAudit } from '@/server/audit';
import { currentUserId } from '@/server/context';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const page = Number(new URL(request.url).searchParams.get('page') ?? 1);
  return json(await listAudit(currentUserId(), Number.isInteger(page) && page > 0 ? page : 1));
});
