import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest, handle, json, parseBody } from '@/lib/http';
import { categorySchema } from '@/lib/validators';
import { ensureValeDefaults, toValeCategoryDTO } from '@/server/vale';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  await ensureValeDefaults();
  const categories = await prisma.valeCategory.findMany({ orderBy: { name: 'asc' } });
  return json(categories.map(toValeCategoryDTO));
});

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, categorySchema);
  try {
    const created = await prisma.valeCategory.create({ data: body });
    return json(toValeCategoryDTO(created), 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw badRequest('Já existe uma categoria com esse nome');
    }
    throw error;
  }
});
