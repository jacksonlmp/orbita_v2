import { currentMonthKey } from '@/lib/dates';
import { handle, json } from '@/lib/http';
import { monthQuerySchema } from '@/lib/validators';
import { getSummary } from '@/server/finance';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const month = monthQuerySchema.parse(new URL(request.url).searchParams.get('month') ?? currentMonthKey());
  return json(await getSummary(month));
});
