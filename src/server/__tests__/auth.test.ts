import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PATCH as patchEntry } from '@/app/api/entries/[id]/route';
import { GET as listCategories } from '@/app/api/categories/route';
import { POST as createEntry } from '@/app/api/entries/route';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as register } from '@/app/api/auth/register/route';
import { PUT as changePassword } from '@/app/api/account/password/route';
import { prisma } from '@/lib/db';
import { createPasswordReset, resetPassword } from '../auth/account';
import { runAsUser } from '../context';
import { createInstallments, listEntries } from '../finance';
import { createProject, getProject, listProjects } from '../projects';
import { createTask, listTags } from '../todos';
import { listAudit } from '../audit';

vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: (task: () => Promise<void>) => task(),
}));

const PASSWORD = 'senha-segura-1';

const send = (path: string, method: string, body?: unknown, cookie?: string) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

async function signUp(email: string) {
  const response = await register(
    send('/api/auth/register', 'POST', {
      name: 'Pessoa',
      email,
      password: PASSWORD,
      confirmPassword: PASSWORD,
    }),
  );
  expect(response.status).toBe(201);
  const cookie = response.headers.get('set-cookie')!.split(';')[0];
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  return { cookie, id: user.id, header: response.headers.get('set-cookie')! };
}

const context = (id: string) => ({ params: Promise.resolve({ id }) });

let ana: Awaited<ReturnType<typeof signUp>>;
let bia: Awaited<ReturnType<typeof signUp>>;

beforeAll(async () => {
  ana = await signUp('ana@orbita.local');
  bia = await signUp('bia@orbita.local');
});

describe('authentication', () => {
  it('stores only a salted hash and sends a protected cookie', async () => {
    const [first, second] = await prisma.user.findMany({ where: { id: { in: [ana.id, bia.id] } } });
    expect(first.passwordHash).toMatch(/^scrypt\$/);
    expect(first.passwordHash).not.toContain(PASSWORD);
    expect(first.passwordHash).not.toBe(second.passwordHash);
    expect(ana.header).toContain('HttpOnly');
    expect(ana.header).toContain('SameSite=Lax');
  });

  it('rejects requests without a session and wrong passwords', async () => {
    expect(
      (await (listCategories as (request: Request) => Promise<Response>)(send('/api/categories', 'GET')))
        .status,
    ).toBe(401);
    const response = await login(
      send('/api/auth/login', 'POST', { email: 'ana@orbita.local', password: 'errada' }),
    );
    expect(response.status).toBe(400);
  });

  it('refuses cross-site writes', async () => {
    const request = send('/api/entries', 'POST', {}, ana.cookie);
    request.headers.set('sec-fetch-site', 'cross-site');
    expect((await createEntry(request)).status).toBe(403);
  });
});

describe('isolation between users', () => {
  it('fails closed when there is no user in context', async () => {
    await expect(prisma.entry.findMany()).rejects.toThrow(/sem usuário/);
  });

  it('hides and protects the records of another user', async () => {
    const created = await createEntry(
      send(
        '/api/entries',
        'POST',
        { type: 'EXPENSE', description: 'Segredo', amountCents: 100, dueDate: '2026-12-10' },
        ana.cookie,
      ),
    );
    const entry = await created.json();

    expect(await runAsUser(bia.id, () => listEntries('2026-12'))).toEqual([]);
    const tampered = await patchEntry(
      send(`/api/entries/${entry.id}`, 'PATCH', { paid: true }, bia.cookie),
      context(entry.id),
    );
    expect(tampered.status).toBe(404);
  });

  it('refuses references to records of another user', async () => {
    const category = await runAsUser(ana.id, () => prisma.category.findFirstOrThrow());
    await expect(
      runAsUser(bia.id, () =>
        createInstallments({
          description: 'x',
          totalCents: 200,
          count: 2,
          firstDueDate: '2026-12-10',
          categoryId: category.id,
        }),
      ),
    ).rejects.toThrow(/não encontrado/);

    const tags = await runAsUser(ana.id, listTags);
    await expect(
      runAsUser(bia.id, () =>
        createTask({
          title: 't',
          description: null,
          date: '2026-12-10',
          deadline: null,
          priority: 4,
          tagIds: [tags[0].id],
          repeatDays: [],
        }),
      ),
    ).rejects.toThrow();
  });

  it('owns nested records and keeps default tags per user', async () => {
    const id = await runAsUser(ana.id, () =>
      createProject({
        name: 'P',
        description: null,
        color: '#3B82F6',
        status: 'ACTIVE',
        startDate: null,
        dueDate: null,
      }),
    );
    expect(await runAsUser(ana.id, () => prisma.boardColumn.count())).toBe(3);
    expect(await runAsUser(bia.id, () => prisma.boardColumn.count())).toBe(0);
    expect(await runAsUser(bia.id, () => getProject(id))).toBeNull();
    expect(await runAsUser(bia.id, listProjects)).toEqual([]);
    expect(await runAsUser(bia.id, listTags)).toHaveLength(5);
  });

  it('records each user actions only in their own audit log', async () => {
    const anaLog = await listAudit(ana.id, 1);
    expect(anaLog.items.map((item) => [item.action, item.detail])).toContainEqual([
      'Criou lançamento',
      'Segredo',
    ]);
    const biaLog = await listAudit(bia.id, 1);
    expect(biaLog.items.some((item) => item.detail === 'Segredo')).toBe(false);
    expect(JSON.stringify([anaLog, biaLog])).not.toContain(PASSWORD);
  });
});

describe('password changes', () => {
  it('uses a recovery link only once and ends the open sessions', async () => {
    const link = await createPasswordReset(bia.id);
    const token = link.split('#token=')[1];
    await resetPassword(token, 'outra-senha-2');
    await expect(resetPassword(token, 'terceira-senha-3')).rejects.toThrow(/inválido/);
    expect(await prisma.session.count({ where: { userId: bia.id } })).toBe(0);
  });

  it('requires the current password to change it', async () => {
    const body = { password: 'nova-senha-9', confirmPassword: 'nova-senha-9' };
    const wrong = await changePassword(
      send('/api/account/password', 'PUT', { ...body, currentPassword: 'errada' }, ana.cookie),
    );
    expect(wrong.status).toBe(400);
    const right = await changePassword(
      send('/api/account/password', 'PUT', { ...body, currentPassword: PASSWORD }, ana.cookie),
    );
    expect(right.status).toBe(200);
  });

  it('limits repeated login attempts', async () => {
    const attempt = () =>
      login(send('/api/auth/login', 'POST', { email: 'ana@orbita.local', password: 'errada' }));
    const statuses = [];
    for (let index = 0; index < 10; index += 1) statuses.push((await attempt()).status);
    expect(statuses.at(-1)).toBe(429);
  });
});
