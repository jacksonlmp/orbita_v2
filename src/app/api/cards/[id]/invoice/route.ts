import { currentMonthKey } from '@/lib/dates';
import { handle, json, notFound, parseBody } from '@/lib/http';
import { invoiceSchema, monthQuerySchema } from '@/lib/validators';
import { deleteInvoice, getInvoice, setInvoice } from '@/server/cards';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

const monthOf = (request: Request) =>
  monthQuerySchema.parse(new URL(request.url).searchParams.get('month') ?? currentMonthKey());

export const GET = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const invoice = await getInvoice(id, monthOf(request));
  if (!invoice) throw notFound('Cartão não encontrado');
  return json(invoice);
});

export const PUT = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const { amountCents } = await parseBody(request, invoiceSchema);
  const month = monthOf(request);
  if (!(await setInvoice(id, month, amountCents))) throw notFound('Cartão não encontrado');
  return json(await getInvoice(id, month));
});

export const DELETE = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  if (!(await deleteInvoice(id, monthOf(request)))) throw notFound('Fatura não encontrada');
  return json({ deleted: true });
});
