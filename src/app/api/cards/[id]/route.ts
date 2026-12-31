import { prisma } from '@/lib/db';
import { handle, json, notFound, parseBody } from '@/lib/http';
import { cardSchema } from '@/lib/validators';
import { getCardDTO, syncInvoiceDetails } from '@/server/cards';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, cardSchema);
  const existing = await prisma.card.findUnique({ where: { id } });
  if (!existing) throw notFound();
  await prisma.card.update({ where: { id }, data: { ...body, last4: body.last4 || null } });
  await syncInvoiceDetails(id);
  return json(await getCardDTO(id));
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  const existing = await prisma.card.findUnique({ where: { id } });
  if (!existing) throw notFound();
  await prisma.card.delete({ where: { id } });
  return json({ deleted: true });
});
