import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest, handle, json, parseBody } from '@/lib/http';
import { categorySchema } from '@/lib/validators';
import { toCategoryDTO } from '@/server/finance';
import { ensureSystemCategories } from '@/server/system-categories';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  await ensureSystemCategories();
  const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
  return json(categories.map((category) => toCategoryDTO(category)));
});

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, categorySchema);
  try {
    const created = await prisma.category.create({ data: body });
    return json(toCategoryDTO(created), 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw badRequest('Já existe uma categoria com esse nome');
    }
    throw error;
  }
});
