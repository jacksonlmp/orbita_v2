import { handle, json, parseBody } from '@/lib/http';
import { currentMonthKey } from '@/lib/dates';
import { fuelSchema, monthQuerySchema } from '@/lib/validators';
import { createFuel, getFuelMonth } from '@/server/car';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const month = new URL(request.url).searchParams.get('month') ?? currentMonthKey();
  return json(await getFuelMonth(monthQuerySchema.parse(month)));
});

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, fuelSchema);
  return json(await createFuel(body), 201);
});
