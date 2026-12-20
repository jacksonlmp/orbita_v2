import { prisma } from '@/lib/db';
import { handle, json, parseBody } from '@/lib/http';
import { currentMonthKey, monthKeyOf, parseISODate } from '@/lib/dates';
import { entryCreateSchema, monthQuerySchema } from '@/lib/validators';
import { listEntries, toEntryDTO } from '@/server/finance';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const { searchParams } = new URL(request.url);
  const month = monthQuerySchema.parse(searchParams.get('month') ?? currentMonthKey());
  return json(await listEntries(month));
});

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, entryCreateSchema);
  const entry = await prisma.entry.create({
    data: {
      type: body.type,
      description: body.description,
      amountCents: body.amountCents,
      dueDate: parseISODate(body.dueDate),
      monthKey: monthKeyOf(body.dueDate),
      categoryId: body.categoryId ?? null,
      paid: body.paid ?? false,
      paidAt: body.paid ? new Date() : null,
    },
    include: { category: true },
  });
  return json(toEntryDTO(entry), 201);
});
