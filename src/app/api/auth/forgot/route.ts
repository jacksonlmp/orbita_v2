import { after } from 'next/server';
import { prisma } from '@/lib/db';
import { handlePublic, json, parseBody } from '@/lib/http';
import { forgotPasswordSchema } from '@/lib/validators';
import { recordAudit } from '@/server/audit';
import { createPasswordReset } from '@/server/auth/account';
import { sendPasswordReset } from '@/server/auth/mailer';
import { consumeAttempt } from '@/server/auth/rate-limit';
import { clientInfo } from '@/server/auth/request';

export const POST = handlePublic(async (request) => {
  const { email } = await parseBody(request, forgotPasswordSchema);
  await consumeAttempt(`forgot-ip:${clientInfo(request).ip}`, 10);
  await consumeAttempt(`forgot:${email}`, 3);
  after(async () => {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return;
    await sendPasswordReset(user.email, await createPasswordReset(user.id));
    await recordAudit(request, user.id, 'Pediu a recuperação de senha');
  });
  return json({ ok: true });
});
