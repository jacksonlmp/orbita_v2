import { handle, json, parseBody } from '@/lib/http';
import { settingsSchema } from '@/lib/validators';
import { getOpeningBalance, setOpeningBalance } from '@/server/finance';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json({ openingBalanceCents: await getOpeningBalance() }));

export const PUT = handle(async (request: Request) => {
  const body = await parseBody(request, settingsSchema);
  await setOpeningBalance(body.openingBalanceCents);
  return json(body);
});
