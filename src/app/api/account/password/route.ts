import { handle, json, parseBody, HttpError } from '@/lib/http';
import { changePasswordSchema } from '@/lib/validators';
import { recordAudit } from '@/server/audit';
import { changePassword } from '@/server/auth/account';
import { consumeAttempt } from '@/server/auth/rate-limit';
import { findSession } from '@/server/auth/session';
import { currentUserId } from '@/server/context';

export const PUT = handle(async (request: Request) => {
  const userId = currentUserId();
  await consumeAttempt(`password:${userId}`, 8);
  const body = await parseBody(request, changePasswordSchema);
  const session = await findSession(request);
  if (!session) throw new HttpError(401, 'Sua sessão expirou');
  await changePassword(userId, session.id, body.currentPassword, body.password);
  await recordAudit(request, userId, 'Trocou a senha');
  return json({ ok: true });
});
