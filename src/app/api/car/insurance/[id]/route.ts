import { handle, json, notFound, parseBody } from '@/lib/http';
import { insuranceUpdateSchema } from '@/lib/validators';
import { deleteInsurance, updateInsurance } from '@/server/insurance';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, insuranceUpdateSchema);
  if (!(await updateInsurance(id, body))) throw notFound('Seguro não encontrado');
  return json({ updated: true });
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteInsurance(id))) throw notFound('Seguro não encontrado');
  return json({ deleted: true });
});
