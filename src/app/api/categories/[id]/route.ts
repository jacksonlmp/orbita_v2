import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest, handle, json, notFound, parseBody } from '@/lib/http';
import { categorySchema } from '@/lib/validators';
import { toCategoryDTO } from '@/server/finance';

type Context = { params: Promise<{ id: string }> };

async function assertEditable(id: string) {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw notFound();
  if (category.systemKey) throw badRequest('Essa categoria é fixa e não pode ser alterada ou excluída');
}

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, categorySchema);
  await assertEditable(id);
  try {
    const updated = await prisma.category.update({ where: { id }, data: body });
    return json(toCategoryDTO(updated));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') throw notFound();
      if (error.code === 'P2002') throw badRequest('Já existe uma categoria com esse nome');
    }
    throw error;
  }
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  await assertEditable(id);
  await prisma.category.delete({ where: { id } });
  return json({ deleted: true });
});
