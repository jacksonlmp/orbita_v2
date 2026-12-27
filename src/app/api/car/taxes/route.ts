import { handle, json, parseBody } from '@/lib/http';
import { vehicleTaxSchema } from '@/lib/validators';
import { createVehicleTaxes, listVehicleTaxes } from '@/server/taxes';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listVehicleTaxes()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, vehicleTaxSchema);
  return json({ created: await createVehicleTaxes(body) }, 201);
});
