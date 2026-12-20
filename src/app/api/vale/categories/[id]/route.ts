import { prisma } from '@/lib/db';
import { handle, json, notFound } from '@/lib/http';

type Context = { params: Promise<{ id: string }> };

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  const existing = await prisma.valeCategory.findUnique({ where: { id } });
  if (!existing) throw notFound();
  await prisma.valeCategory.delete({ where: { id } });
  return json({ deleted: true });
});
