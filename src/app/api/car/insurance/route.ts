import { handle, json, parseBody } from '@/lib/http';
import { insuranceSchema } from '@/lib/validators';
import { createInsurance, listInsurances } from '@/server/insurance';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listInsurances()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, insuranceSchema);
  return json({ id: await createInsurance(body) }, 201);
});
