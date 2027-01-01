import { handle, json, parseBody } from '@/lib/http';
import { habitSchema } from '@/lib/validators';
import { createHabit, listHabits } from '@/server/habits';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listHabits()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, habitSchema);
  return json({ id: await createHabit(body) }, 201);
});
