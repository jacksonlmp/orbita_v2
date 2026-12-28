import { handlePublic, json, parseBody } from '@/lib/http';
import { registerSchema } from '@/lib/validators';
import { recordAudit } from '@/server/audit';
import { registerUser } from '@/server/auth/account';
import { consumeAttempt } from '@/server/auth/rate-limit';
import { clientInfo } from '@/server/auth/request';
import { createSession } from '@/server/auth/session';

export const POST = handlePublic(async (request) => {
  await consumeAttempt(`register:${clientInfo(request).ip}`, 10);
  const body = await parseBody(request, registerSchema);
  const user = await registerUser(body);
  await recordAudit(request, user.id, 'Criou a conta');
  const response = json({ name: user.name, email: user.email }, 201);
  response.headers.append('Set-Cookie', await createSession(user.id));
  return response;
});
