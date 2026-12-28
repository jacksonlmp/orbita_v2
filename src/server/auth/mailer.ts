const PRODUCTION = process.env.NODE_ENV === 'production';

export function appUrl(): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return 'http://localhost:3000';
}

export async function sendPasswordReset(to: string, link: string): Promise<void> {
  const { RESEND_API_KEY: apiKey, EMAIL_FROM: from } = process.env;
  if (!apiKey || !from) {
    if (PRODUCTION) console.error('Recuperação de senha sem envio: configure RESEND_API_KEY e EMAIL_FROM');
    else console.info(`Link de redefinição de senha para ${to}: ${link}`);
    return;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to,
      subject: 'Redefinição de senha · Orbita',
      text: `Recebemos um pedido para redefinir sua senha.\n\nAbra o link abaixo em até 30 minutos:\n${link}\n\nSe não foi você, ignore este e-mail.`,
    }),
  });
  if (!response.ok) console.error(`Falha ao enviar o e-mail de recuperação: HTTP ${response.status}`);
}
