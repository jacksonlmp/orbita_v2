import { prisma } from '@/lib/db';
import { handle, json } from '@/lib/http';
import { currentUserId } from '@/server/context';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: currentUserId() },
    select: { name: true, email: true },
  });
  return json(user);
});
