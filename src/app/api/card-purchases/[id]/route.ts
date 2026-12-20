import { badRequest, handle, json, notFound } from '@/lib/http';
import { prisma } from '@/lib/db';
import { deletePurchase } from '@/server/cards';

type Context = { params: Promise<{ id: string }> };

export const DELETE = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const scope = new URL(request.url).searchParams.get('scope') ?? 'one';
  if (scope !== 'one' && scope !== 'following' && scope !== 'all') throw badRequest('Escopo inválido');
  const existing = await prisma.cardPurchase.findUnique({ where: { id } });
  if (!existing) throw notFound();
  return json({ deleted: await deletePurchase(id, scope) });
});
