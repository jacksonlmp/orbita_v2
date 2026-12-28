import { handle, json } from '@/lib/http';
import { deleteMovement } from '@/server/reserves';

type Context = { params: Promise<{ id: string; movementId: string }> };

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id, movementId } = await params;
  await deleteMovement(id, movementId);
  return json({ deleted: true });
});
