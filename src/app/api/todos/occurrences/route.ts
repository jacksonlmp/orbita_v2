import { handle, json } from '@/lib/http';
import { rangeQuerySchema } from '@/lib/validators';
import { listOccurrences } from '@/server/todos';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const { from, to } = rangeQuerySchema.parse({ from: params.get('from'), to: params.get('to') });
  return json(await listOccurrences(from, to, params.get('overdue') === '1'));
});
