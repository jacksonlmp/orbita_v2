import { PrismaClient } from '@prisma/client';
import { delegateName, OWNED_MODELS } from '../src/server/ownership';

const DEFAULTS_CREATED_BY_THE_APP = ['Category', 'ValeCategory', 'Tag', 'Module', 'Setting'];

type Delegate = {
  count(args: unknown): Promise<number>;
  updateMany(args: unknown): Promise<{ count: number }>;
  deleteMany(args: unknown): Promise<unknown>;
};

const prisma = new PrismaClient();

const delegate = (client: unknown, model: string) =>
  (client as Record<string, Delegate>)[delegateName(model)];

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error('Uso: npm run auth:claim -- seu@email.com');
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error('Conta não encontrada. Cadastre-se no app antes de rodar este comando.');

  for (const model of OWNED_MODELS.filter((name) => !DEFAULTS_CREATED_BY_THE_APP.includes(name))) {
    if ((await delegate(prisma, model).count({ where: { userId: user.id } })) > 0) {
      throw new Error(`A conta já tem registros em ${model}. Use uma conta recém-criada.`);
    }
  }

  await prisma.$transaction(
    async (tx) => {
      for (const model of OWNED_MODELS) {
        const orphans = await delegate(tx, model).count({ where: { userId: null } });
        if (orphans === 0) continue;
        if (DEFAULTS_CREATED_BY_THE_APP.includes(model)) {
          await delegate(tx, model).deleteMany({ where: { userId: user.id } });
        }
        await delegate(tx, model).updateMany({ where: { userId: null }, data: { userId: user.id } });
        console.log(`${model}: ${orphans}`);
      }
    },
    { timeout: 120_000 },
  );
  console.log(`Dados antigos agora pertencem a ${email}.`);
}

main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
