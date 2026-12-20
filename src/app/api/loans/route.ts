import { handle, json, parseBody } from '@/lib/http';
import { loanSchema } from '@/lib/validators';
import { createLoan, getLoanDetail, listLoans } from '@/server/loans';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const kind = new URL(request.url).searchParams.get('kind') === 'FINANCING' ? 'FINANCING' : 'LOAN';
  return json(await listLoans(kind));
});

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, loanSchema);
  const id = await createLoan(body);
  const detail = await getLoanDetail(id);
  return json(detail?.loan, 201);
});
