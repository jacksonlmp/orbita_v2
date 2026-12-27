import { handle, json, notFound, parseBody } from '@/lib/http';
import { vehicleTaxUpdateSchema } from '@/lib/validators';
import { deleteVehicleTax, updateVehicleTax } from '@/server/taxes';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, vehicleTaxUpdateSchema);
  if (!(await updateVehicleTax(id, body))) throw notFound();
  return json({ updated: true });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteVehicleTax(id))) throw notFound();
  return json({ deleted: true });
});
