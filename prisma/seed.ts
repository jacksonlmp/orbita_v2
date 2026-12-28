import { addMonths, currentMonthKey, dateFor } from '../src/lib/dates';
import { MODULE_CATALOG } from '../src/modules/registry';
import { registerUser } from '../src/server/auth/account';
import { currentUserId, runAsUser } from '../src/server/context';
import { prisma } from '../src/lib/db';
import { createInstallments, ensureRecurringForRange, setOpeningBalance } from '../src/server/finance';

const DEMO = { name: 'Demo', email: 'demo@orbita.local', password: 'orbita-demo-123' };

const CATEGORIES = [
  { name: 'Moradia', color: '#3B82F6' },
  { name: 'Contas de casa', color: '#06B6D4' },
  { name: 'Assinaturas', color: '#8B5CF6' },
  { name: 'Alimentação', color: '#22C55E' },
  { name: 'Transporte', color: '#F59E0B' },
  { name: 'Lazer', color: '#EC4899' },
  { name: 'Salário', color: '#10B981' },
  { name: 'Outros', color: '#64748B' },
];

async function seedModules() {
  for (const [index, module] of MODULE_CATALOG.entries()) {
    await prisma.module.upsert({
      where: { userId_key: { userId: currentUserId(), key: module.key } },
      update: {},
      create: { key: module.key, enabled: module.defaultEnabled, position: index },
    });
  }
}

async function seedFinance() {
  if ((await prisma.entry.count()) > 0) return;

  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { userId_name: { userId: currentUserId(), name: category.name } },
      update: {},
      create: category,
    });
  }
  const byName = Object.fromEntries(
    (await prisma.category.findMany()).map((category) => [category.name, category.id]),
  );

  const current = currentMonthKey();
  const start = addMonths(current, -5);

  const recurring = [
    { type: 'INCOME', description: 'Salário', amountCents: 780000, dayOfMonth: 5, category: 'Salário' },
    { type: 'EXPENSE', description: 'Aluguel', amountCents: 220000, dayOfMonth: 10, category: 'Moradia' },
    { type: 'EXPENSE', description: 'Condomínio', amountCents: 48000, dayOfMonth: 10, category: 'Moradia' },
    {
      type: 'EXPENSE',
      description: 'Energia elétrica',
      amountCents: 21050,
      dayOfMonth: 15,
      category: 'Contas de casa',
    },
    {
      type: 'EXPENSE',
      description: 'Internet',
      amountCents: 12990,
      dayOfMonth: 20,
      category: 'Contas de casa',
    },
    { type: 'EXPENSE', description: 'Streaming', amountCents: 5590, dayOfMonth: 22, category: 'Assinaturas' },
    { type: 'EXPENSE', description: 'Academia', amountCents: 11900, dayOfMonth: 28, category: 'Lazer' },
  ];
  for (const item of recurring) {
    await prisma.recurring.create({
      data: {
        type: item.type,
        description: item.description,
        amountCents: item.amountCents,
        dayOfMonth: item.dayOfMonth,
        startMonth: start,
        categoryId: byName[item.category],
      },
    });
  }

  await createInstallments({
    description: 'Notebook',
    totalCents: 480000,
    count: 10,
    firstDueDate: `${addMonths(current, -2)}-12`,
    categoryId: byName['Outros'],
  });
  await createInstallments({
    description: 'Geladeira',
    totalCents: 270000,
    count: 6,
    firstDueDate: `${current}-18`,
    categoryId: byName['Moradia'],
  });

  await ensureRecurringForRange(start, addMonths(current, 3));

  const today = new Date();
  const cutoff = dateFor(current, today.getDate());
  await prisma.entry.updateMany({
    where: { dueDate: { lte: cutoff } },
    data: { paid: true, paidAt: new Date() },
  });
  await prisma.entry.updateMany({
    where: { type: 'EXPENSE', description: 'Energia elétrica', monthKey: current },
    data: { paid: false, paidAt: null },
  });

  await setOpeningBalance(250000);
}

async function main() {
  const host = new URL(process.env.DATABASE_URL ?? '').hostname;
  if (!['localhost', '127.0.0.1'].includes(host)) throw new Error('A seed só roda em um Postgres local.');
  const user = (await prisma.user.findUnique({ where: { email: DEMO.email } })) ?? (await registerUser(DEMO));
  await runAsUser(user.id, async () => {
    await seedModules();
    await seedFinance();
  });
  console.log(`Conta de demonstração: ${DEMO.email} / ${DEMO.password}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
