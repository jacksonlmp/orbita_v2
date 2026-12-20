import { prisma } from '@/lib/db';
import { monthKeyOf, parseISODate } from '@/lib/dates';
import { handle, json, notFound, parseBody } from '@/lib/http';
import { valeCreditSchema } from '@/lib/validators';
import { toValeCreditDTO } from '@/server/vale';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, valeCreditSchema);
  const existing = await prisma.valeCredit.findUnique({ where: { id } });
  if (!existing) throw notFound();
  const updated = await prisma.valeCredit.update({
    where: { id },
    data: { amountCents: body.amountCents, date: parseISODate(body.date), monthKey: monthKeyOf(body.date) },
  });
  return json(toValeCreditDTO(updated));
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  const existing = await prisma.valeCredit.findUnique({ where: { id } });
  if (!existing) throw notFound();
  await prisma.valeCredit.delete({ where: { id } });
  return json({ deleted: true });
});
