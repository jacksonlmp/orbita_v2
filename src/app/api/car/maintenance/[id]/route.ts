import { handle, json, notFound, parseBody } from '@/lib/http';
import { maintenanceSchema } from '@/lib/validators';
import { deleteMaintenance, updateMaintenance } from '@/server/car';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, maintenanceSchema);
  const item = await updateMaintenance(id, body);
  if (!item) throw notFound('Manutenção não encontrada');
  return json(item);
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteMaintenance(id))) throw notFound('Manutenção não encontrada');
  return json({ deleted: true });
});
