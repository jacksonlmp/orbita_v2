import { addMonths, currentMonthKey, monthRange } from '@/lib/dates';
import { badRequest, handle, json } from '@/lib/http';
import { monthQuerySchema } from '@/lib/validators';
import { getFlow } from '@/server/finance';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const { searchParams } = new URL(request.url);
  const current = currentMonthKey();
  const from = monthQuerySchema.parse(searchParams.get('from') ?? addMonths(current, -4));
  const to = monthQuerySchema.parse(searchParams.get('to') ?? addMonths(current, 1));
  if (from > to) throw badRequest('Período inválido');
  if (monthRange(from, to).length > 36) throw badRequest('Período máximo de 36 meses');
  return json(await getFlow(from, to));
});
