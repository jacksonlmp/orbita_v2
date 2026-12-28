import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest, HttpError } from '@/lib/errors';
import { runAsUser } from '../context';
import { appUrl } from './mailer';
import { hashPassword, verifyPassword } from './password';
import { createToken, hashToken } from './tokens';

const RESET_MINUTES = 30;

const DEFAULT_CATEGORIES = [
  { name: 'Moradia', color: '#3B82F6' },
  { name: 'Contas de casa', color: '#06B6D4' },
  { name: 'Assinaturas', color: '#8B5CF6' },
  { name: 'Alimentação', color: '#22C55E' },
  { name: 'Transporte', color: '#F59E0B' },
  { name: 'Lazer', color: '#EC4899' },
  { name: 'Salário', color: '#10B981' },
  { name: 'Outros', color: '#64748B' },
];

const emailTaken = () =>
  new HttpError(409, 'E-mail já cadastrado', undefined, 'Entre na sua conta ou recupere a senha.');

export async function registerUser(input: { name: string; email: string; password: string }) {
  const passwordHash = await hashPassword(input.password);
  let user;
  try {
    user = await prisma.user.create({ data: { name: input.name, email: input.email, passwordHash } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw emailTaken();
    throw error;
  }
  await runAsUser(user.id, () => prisma.category.createMany({ data: DEFAULT_CATEGORIES }));
  return user;
}

let decoyHash: Promise<string> | undefined;

export async function authenticate(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  decoyHash ??= hashPassword(createToken());
  const valid = await verifyPassword(password, user?.passwordHash ?? (await decoyHash));
  return { user, valid: Boolean(user) && valid };
}

export async function createPasswordReset(userId: string): Promise<string> {
  const token = createToken();
  await prisma.$transaction([
    prisma.passwordReset.deleteMany({ where: { userId } }),
    prisma.passwordReset.create({
      data: {
        userId,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000),
      },
    }),
  ]);
  return `${appUrl()}/redefinir-senha#token=${token}`;
}

const invalidLink = () =>
  new HttpError(400, 'Link inválido ou expirado', undefined, 'Peça um novo link de recuperação.');

export async function resetPassword(token: string, password: string): Promise<string> {
  const reset = await prisma.passwordReset.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!reset || reset.usedAt || reset.expiresAt < new Date()) throw invalidLink();
  const passwordHash = await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordReset.updateMany({
      where: { id: reset.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) throw invalidLink();
    await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: reset.userId } });
  });
  return reset.userId;
}

export async function changePassword(
  userId: string,
  sessionId: string,
  currentPassword: string,
  password: string,
): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw badRequest('A senha atual está incorreta');
  }
  const passwordHash = await hashPassword(password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId, id: { not: sessionId } } }),
    prisma.passwordReset.deleteMany({ where: { userId } }),
  ]);
}
