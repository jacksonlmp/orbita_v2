import { handle, json, notFound, parseBody } from '@/lib/http';
import { selectedVehicleSchema } from '@/lib/validators';
import { selectVehicle } from '@/server/vehicles';

export const PUT = handle(async (request: Request) => {
  const body = await parseBody(request, selectedVehicleSchema);
  if (!(await selectVehicle(body.id))) throw notFound('Veículo não encontrado');
  return json({ selectedId: body.id });
});
