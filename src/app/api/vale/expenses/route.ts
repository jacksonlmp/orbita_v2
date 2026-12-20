import { prisma } from '@/lib/db';
import { monthKeyOf, parseISODate } from '@/lib/dates';
import { badRequest, handle, json, parseBody } from '@/lib/http';
import { valeExpenseSchema } from '@/lib/validators';
import { toValeExpenseDTO } from '@/server/vale';

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, valeExpenseSchema);
  const category = await prisma.valeCategory.findUnique({ where: { id: body.categoryId } });
  if (!category) throw badRequest('Categoria não encontrada');
  const expense = await prisma.valeExpense.create({
    data: {
      categoryId: body.categoryId,
      description: body.description,
      amountCents: body.amountCents,
      date: parseISODate(body.date),
      monthKey: monthKeyOf(body.date),
    },
    include: { category: true },
  });
  return json(toValeExpenseDTO(expense), 201);
});
