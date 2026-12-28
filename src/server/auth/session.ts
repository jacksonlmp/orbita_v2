import { prisma } from '@/lib/db';
import { SESSION_COOKIE } from '@/lib/session-cookie';
import { createToken, hashToken } from './tokens';

const SESSION_DAYS = 30;

export function readSessionToken(request: Request): string | null {
  const cookies = request.headers.get('cookie') ?? '';
  const match = cookies.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return match ? match[1] : null;
}

const cookie = (value: string, maxAge: number) =>
  [
    `${SESSION_COOKIE}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
    ...(process.env.NODE_ENV === 'production' ? ['Secure'] : []),
  ].join('; ');

export const clearedSessionCookie = () => cookie('', 0);

export async function createSession(userId: string): Promise<string> {
  const token = createToken();
  const maxAge = SESSION_DAYS * 86_400;
  await prisma.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + maxAge * 1000) },
  });
  return cookie(token, maxAge);
}

export async function findSession(request: Request) {
  const token = readSessionToken(request);
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, name: true, email: true, createdAt: true } } },
  });
  return session && session.expiresAt > new Date() ? session : null;
}
