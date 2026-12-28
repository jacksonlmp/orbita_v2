import { badRequest, handlePublic, json, parseBody } from '@/lib/http';
import { loginSchema } from '@/lib/validators';
import { recordAudit } from '@/server/audit';
import { authenticate } from '@/server/auth/account';
import { clearAttempts, consumeAttempt } from '@/server/auth/rate-limit';
import { clientInfo } from '@/server/auth/request';
import { createSession } from '@/server/auth/session';

export const POST = handlePublic(async (request) => {
  const body = await parseBody(request, loginSchema);
  const { ip } = clientInfo(request);
  await consumeAttempt(`login-ip:${ip}`, 30);
  await consumeAttempt(`login:${body.email}:${ip}`, 8);
  const { user, valid } = await authenticate(body.email, body.password);
  if (!user || !valid) {
    if (user) await recordAudit(request, user.id, 'Tentativa de login com senha incorreta');
    throw badRequest('E-mail ou senha incorretos');
  }
  await clearAttempts(`login:${body.email}:${ip}`);
  await recordAudit(request, user.id, 'Entrou na conta');
  const response = json({ name: user.name, email: user.email });
  response.headers.append('Set-Cookie', await createSession(user.id));
  return response;
});
