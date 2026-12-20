import { handle, json, notFound, parseBody } from '@/lib/http';
import { fuelSchema } from '@/lib/validators';
import { deleteFuel, updateFuel } from '@/server/car';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, fuelSchema);
  const item = await updateFuel(id, body);
  if (!item) throw notFound('Abastecimento não encontrado');
  return json(item);
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteFuel(id))) throw notFound('Abastecimento não encontrado');
  return json({ deleted: true });
});
