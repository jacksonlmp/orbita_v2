import { prisma } from '@/lib/db';
import { monthKeyOf, parseISODate } from '@/lib/dates';
import { badRequest, handle, json, notFound, parseBody } from '@/lib/http';
import { valeExpenseSchema } from '@/lib/validators';
import { toValeExpenseDTO } from '@/server/vale';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, valeExpenseSchema);
  const existing = await prisma.valeExpense.findUnique({ where: { id } });
  if (!existing) throw notFound();
  const category = await prisma.valeCategory.findUnique({ where: { id: body.categoryId } });
  if (!category) throw badRequest('Categoria não encontrada');
  const updated = await prisma.valeExpense.update({
    where: { id },
    data: {
      categoryId: body.categoryId,
      description: body.description,
      amountCents: body.amountCents,
      date: parseISODate(body.date),
      monthKey: monthKeyOf(body.date),
    },
    include: { category: true },
  });
  return json(toValeExpenseDTO(updated));
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  const existing = await prisma.valeExpense.findUnique({ where: { id } });
  if (!existing) throw notFound();
  await prisma.valeExpense.delete({ where: { id } });
  return json({ deleted: true });
});
