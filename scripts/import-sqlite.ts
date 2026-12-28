import { Prisma, PrismaClient } from '@prisma/client';
import { DatabaseSync } from 'node:sqlite';

const ORDER = [
  'Category',
  'Recurring',
  'Card',
  'Vehicle',
  'Loan',
  'VehicleTax',
  'Entry',
  'Module',
  'Setting',
  'CardPurchase',
  'ValeCategory',
  'ValeExpense',
  'ValeCredit',
  'Maintenance',
  'FuelEntry',
  'Tag',
  'Task',
  'TaskCompletion',
  'Project',
  'Note',
  'Board',
  'BoardColumn',
  'BoardCard',
  'Milestone',
];

const ACCOUNT_MODELS = ['User', 'Session', 'PasswordReset', 'AuditLog', 'RateLimit'];

const APP_DEFAULTS = ['Module', 'Setting', 'Tag', 'ValeCategory'];

type Row = Record<string, unknown>;

const prisma = new PrismaClient();
const source = new DatabaseSync(process.argv[2] ?? 'prisma/orbita.db', { readOnly: true });

const delegate = (model: string) =>
  (prisma as unknown as Record<string, Prisma.CategoryDelegate>)[model[0].toLowerCase() + model.slice(1)];

const tables = new Set(
  source
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map((table) => String((table as Row).name)),
);

const read = (table: string) =>
  tables.has(table) ? (source.prepare(`SELECT * FROM "${table}"`).all() as Row[]) : [];

function convert(model: string, row: Row): Row {
  const fields = Prisma.dmmf.datamodel.models.find((item) => item.name === model)!.fields;
  const data: Row = {};
  for (const field of fields) {
    const value = row[field.name];
    if (field.kind !== 'scalar' || value === undefined) continue;
    if (value === null) data[field.name] = null;
    else if (field.type === 'DateTime') data[field.name] = new Date(value as number | string);
    else if (field.type === 'Boolean') data[field.name] = Boolean(value);
    else data[field.name] = typeof value === 'bigint' ? Number(value) : value;
  }
  return data;
}

async function main() {
  const models = Prisma.dmmf.datamodel.models
    .map((model) => model.name)
    .filter((model) => !ACCOUNT_MODELS.includes(model));
  const missing = models.filter((model) => !ORDER.includes(model));
  if (missing.length) throw new Error(`Modelos sem ordem de importação: ${missing.join(', ')}`);

  for (const model of ORDER.filter((item) => !APP_DEFAULTS.includes(item))) {
    if ((await delegate(model).count()) > 0) {
      throw new Error(`O banco de destino já tem dados em ${model}. A importação exige um banco vazio.`);
    }
  }

  await prisma.$transaction(
    async (transaction) => {
      const target = transaction as unknown as Record<string, Prisma.CategoryDelegate>;
      for (const model of APP_DEFAULTS) {
        if (read(model).length)
          await target[model[0].toLowerCase() + model.slice(1)].deleteMany({ where: { userId: null } });
      }
      for (const model of ORDER) {
        const rows = read(model).map((row) => convert(model, row));
        if (!rows.length) continue;
        await target[model[0].toLowerCase() + model.slice(1)].createMany({ data: rows as never });
        console.log(`${model}: ${rows.length}`);
      }
      for (const table of [...tables].filter(
        (name) => name.startsWith('_') && name !== '_prisma_migrations',
      )) {
        const rows = read(table);
        for (const row of rows) {
          await transaction.$executeRawUnsafe(
            `INSERT INTO "${table}" ("A", "B") VALUES ($1, $2)`,
            row.A,
            row.B,
          );
        }
        if (rows.length) console.log(`${table}: ${rows.length}`);
      }
    },
    { timeout: 120_000 },
  );
}

main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
