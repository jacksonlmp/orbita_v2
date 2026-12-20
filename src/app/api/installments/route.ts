import { handle, json, parseBody } from '@/lib/http';
import { installmentCreateSchema } from '@/lib/validators';
import { createInstallments } from '@/server/finance';

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, installmentCreateSchema);
  const created = await createInstallments(body);
  return json({ created }, 201);
});
