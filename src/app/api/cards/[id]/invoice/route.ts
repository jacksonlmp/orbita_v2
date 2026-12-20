import { currentMonthKey } from '@/lib/dates';
import { handle, json, notFound } from '@/lib/http';
import { monthQuerySchema } from '@/lib/validators';
import { getInvoice } from '@/server/cards';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

export const GET = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const month = monthQuerySchema.parse(new URL(request.url).searchParams.get('month') ?? currentMonthKey());
  const invoice = await getInvoice(id, month);
  if (!invoice) throw notFound('Cartão não encontrado');
  return json(invoice);
});
