import { handle, json } from '@/lib/http';
import { monthQuerySchema } from '@/lib/validators';
import { getFuelFlow } from '@/server/car';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const from = monthQuerySchema.parse(params.get('from'));
  const to = monthQuerySchema.parse(params.get('to'));
  return json(await getFuelFlow(from, to));
});
