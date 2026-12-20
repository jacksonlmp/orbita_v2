import { prisma } from '@/lib/db';
import { handle, json, parseBody } from '@/lib/http';
import { recurringCreateSchema } from '@/lib/validators';
import { toRecurringDTO } from '@/server/finance';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  const items = await prisma.recurring.findMany({
    where: { active: true },
    include: { category: true },
    orderBy: [{ dayOfMonth: 'asc' }, { description: 'asc' }],
  });
  return json(items.map(toRecurringDTO));
});

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, recurringCreateSchema);
  const created = await prisma.recurring.create({
    data: {
      type: body.type,
      description: body.description,
      amountCents: body.amountCents,
      dayOfMonth: body.dayOfMonth,
      startMonth: body.startMonth,
      endMonth: body.endMonth ?? null,
      categoryId: body.categoryId ?? null,
    },
    include: { category: true },
  });
  return json(toRecurringDTO(created), 201);
});
