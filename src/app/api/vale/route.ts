import { currentMonthKey } from '@/lib/dates';
import { handle, json, parseBody } from '@/lib/http';
import { monthQuerySchema, valeSettingsSchema } from '@/lib/validators';
import { getValeSummary, setValeMonthly } from '@/server/vale';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const month = monthQuerySchema.parse(new URL(request.url).searchParams.get('month') ?? currentMonthKey());
  return json(await getValeSummary(month));
});

export const PUT = handle(async (request: Request) => {
  const body = await parseBody(request, valeSettingsSchema);
  await setValeMonthly(body.monthlyCents);
  return json(body);
});
