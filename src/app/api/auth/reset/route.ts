import { handlePublic, json, parseBody } from '@/lib/http';
import { resetPasswordSchema } from '@/lib/validators';
import { recordAudit } from '@/server/audit';
import { resetPassword } from '@/server/auth/account';
import { consumeAttempt } from '@/server/auth/rate-limit';
import { clientInfo } from '@/server/auth/request';

export const POST = handlePublic(async (request) => {
  await consumeAttempt(`reset:${clientInfo(request).ip}`, 10);
  const body = await parseBody(request, resetPasswordSchema);
  const userId = await resetPassword(body.token, body.password);
  await recordAudit(request, userId, 'Redefiniu a senha pelo link de recuperação');
  return json({ ok: true });
});
