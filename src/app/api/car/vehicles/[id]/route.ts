import { handle, json, notFound, parseBody } from '@/lib/http';
import { vehicleSchema } from '@/lib/validators';
import { deleteVehicle, updateVehicle } from '@/server/vehicles';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, vehicleSchema);
  const vehicle = await updateVehicle(id, body);
  if (!vehicle) throw notFound('Veículo não encontrado');
  return json(vehicle);
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteVehicle(id))) throw notFound('Veículo não encontrado');
  return json({ deleted: true });
});
