import { handle, json, parseBody } from '@/lib/http';
import { maintenanceSchema } from '@/lib/validators';
import { createMaintenance, listMaintenance } from '@/server/car';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listMaintenance()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, maintenanceSchema);
  return json(await createMaintenance(body), 201);
});
