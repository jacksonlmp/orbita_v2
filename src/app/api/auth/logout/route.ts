import { prisma } from '@/lib/db';
import { handlePublic, json } from '@/lib/http';
import { recordAudit } from '@/server/audit';
import { clearedSessionCookie, findSession } from '@/server/auth/session';

export const POST = handlePublic(async (request) => {
  const session = await findSession(request);
  if (session) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    await recordAudit(request, session.userId, 'Saiu da conta');
  }
  const response = json({ ok: true });
  response.headers.append('Set-Cookie', clearedSessionCookie());
  return response;
});
