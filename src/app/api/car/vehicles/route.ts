import { handle, json, parseBody } from '@/lib/http';
import { vehicleSchema } from '@/lib/validators';
import { createVehicle, listVehicles } from '@/server/vehicles';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listVehicles()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, vehicleSchema);
  return json(await createVehicle(body), 201);
});
