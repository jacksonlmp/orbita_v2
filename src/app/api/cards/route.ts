import { prisma } from '@/lib/db';
import { handle, json, parseBody } from '@/lib/http';
import { cardSchema } from '@/lib/validators';
import { getCardDTO, listCards } from '@/server/cards';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listCards()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, cardSchema);
  const card = await prisma.card.create({ data: { closingDay: 1, ...body, last4: body.last4 || null } });
  return json(await getCardDTO(card.id), 201);
});
