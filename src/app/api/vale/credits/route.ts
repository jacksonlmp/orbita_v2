import { prisma } from '@/lib/db';
import { monthKeyOf, parseISODate } from '@/lib/dates';
import { handle, json, parseBody } from '@/lib/http';
import { valeCreditSchema } from '@/lib/validators';
import { toValeCreditDTO } from '@/server/vale';

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, valeCreditSchema);
  const credit = await prisma.valeCredit.create({
    data: { amountCents: body.amountCents, date: parseISODate(body.date), monthKey: monthKeyOf(body.date) },
  });
  return json(toValeCreditDTO(credit), 201);
});
