import { prisma } from '@/lib/db';
import { handle, json, parseBody } from '@/lib/http';
import { profileSchema } from '@/lib/validators';
import { recordAudit } from '@/server/audit';
import { currentUserId } from '@/server/context';

export const PATCH = handle(async (request: Request) => {
  const { name } = await parseBody(request, profileSchema);
  const user = await prisma.user.update({
    where: { id: currentUserId() },
    data: { name },
    select: { name: true, email: true },
  });
  await recordAudit(request, currentUserId(), 'Alterou o nome', name);
  return json(user);
});
