import { prisma } from '@/lib/db';
import { currentMonthKey } from '@/lib/dates';
import { handle, json, notFound, parseBody } from '@/lib/http';
import { monthQuerySchema, recurringUpdateSchema } from '@/lib/validators';
import { endRecurring, syncRecurringEntries, toRecurringDTO } from '@/server/finance';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, recurringUpdateSchema);
  const existing = await prisma.recurring.findUnique({ where: { id } });
  if (!existing) throw notFound();
  const updated = await prisma.recurring.update({
    where: { id },
    data: {
      description: body.description,
      amountCents: body.amountCents,
      dayOfMonth: body.dayOfMonth,
      endMonth: body.endMonth,
      categoryId: body.categoryId,
    },
    include: { category: true },
  });
  await syncRecurringEntries(id);
  return json(toRecurringDTO(updated));
});

export const DELETE = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const from = monthQuerySchema.parse(new URL(request.url).searchParams.get('from') ?? currentMonthKey());
  const ended = await endRecurring(id, from);
  if (!ended) throw notFound();
  return json({ ended: true });
});
