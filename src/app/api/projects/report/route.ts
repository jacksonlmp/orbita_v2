import { handle, json } from '@/lib/http';
import { rangeQuerySchema } from '@/lib/validators';
import { getReport } from '@/server/projects';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const { from, to } = rangeQuerySchema.parse({ from: params.get('from'), to: params.get('to') });
  return json(await getReport(from, to));
});
