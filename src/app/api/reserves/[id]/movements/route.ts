import { handle, json, parseBody } from '@/lib/http';
import { reserveMovementSchema } from '@/lib/validators';
import { addMovement } from '@/server/reserves';

type Context = { params: Promise<{ id: string }> };

export const POST = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, reserveMovementSchema);
  return json(await addMovement(id, body), 201);
});
