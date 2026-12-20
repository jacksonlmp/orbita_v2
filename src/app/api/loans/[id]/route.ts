import { prisma } from '@/lib/db';
import { handle, json, notFound, parseBody } from '@/lib/http';
import { loanUpdateSchema } from '@/lib/validators';
import { getLoanDetail, updateLoan } from '@/server/loans';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

export const GET = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  const detail = await getLoanDetail(id);
  if (!detail) throw notFound('Empréstimo não encontrado');
  return json(detail);
});

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, loanUpdateSchema);
  if (!(await updateLoan(id, body))) throw notFound('Empréstimo não encontrado');
  return json((await getLoanDetail(id))?.loan);
});

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id } = await params;
  const existing = await prisma.loan.findUnique({ where: { id } });
  if (!existing) throw notFound('Empréstimo não encontrado');
  await prisma.loan.delete({ where: { id } });
  return json({ deleted: true });
});
