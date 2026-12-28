import { Prisma, type Category, type Entry, type Reserve } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest, notFound } from '@/lib/http';
import { monthKeyOf, parseISODate, todayISO, toISODate } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { MovementKind, ReserveDTO } from '@/types/finance';
import { toCategoryDTO } from './finance';

type ReserveInput = {
  name: string;
  bank: string;
  color: string;
  categoryId: string;
  initialCents: number;
};

type ReserveWithRelations = Reserve & { category: Category | null; entries: Entry[] };

const include = {
  category: true,
  entries: { orderBy: [{ dueDate: 'desc' }, { createdAt: 'desc' }] },
} satisfies Prisma.ReserveInclude;

const description = (kind: MovementKind, name: string) =>
  `${kind === 'DEPOSIT' ? 'Depósito' : 'Resgate'} · ${name}`;

const kindOf = (entry: { type: string }): MovementKind => (entry.type === 'INCOME' ? 'WITHDRAW' : 'DEPOSIT');

const balanceOf = (initialCents: number, entries: { type: string; amountCents: number }[]) =>
  entries.reduce(
    (total, entry) => total + (entry.type === 'INCOME' ? -entry.amountCents : entry.amountCents),
    initialCents,
  );

const toReserveDTO = (reserve: ReserveWithRelations): ReserveDTO => ({
  id: reserve.id,
  name: reserve.name,
  bank: reserve.bank,
  color: reserve.color,
  initialCents: reserve.initialCents,
  balanceCents: balanceOf(reserve.initialCents, reserve.entries),
  category: toCategoryDTO(reserve.category),
  movements: reserve.entries.map((entry) => ({
    id: entry.id,
    kind: kindOf(entry),
    amountCents: entry.amountCents,
    date: toISODate(entry.dueDate),
  })),
});

async function assertUserCategory(categoryId: string) {
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) throw notFound('Categoria não encontrada');
  if (category.systemKey) throw badRequest('Escolha uma categoria que não seja fixa');
}

export async function listReserves(): Promise<ReserveDTO[]> {
  const reserves = await prisma.reserve.findMany({ include, orderBy: { createdAt: 'asc' } });
  return reserves.map(toReserveDTO);
}

export async function createReserve(input: ReserveInput): Promise<ReserveDTO> {
  await assertUserCategory(input.categoryId);
  return toReserveDTO(await prisma.reserve.create({ data: input, include }));
}

export async function updateReserve(id: string, input: ReserveInput): Promise<ReserveDTO> {
  const current = await prisma.reserve.findUnique({ where: { id }, include });
  if (!current) throw notFound();
  await assertUserCategory(input.categoryId);
  if (balanceOf(input.initialCents, current.entries) < 0) {
    throw badRequest('O valor inicial não pode deixar a caixinha negativa');
  }
  await prisma.$transaction([
    prisma.reserve.update({ where: { id }, data: input }),
    prisma.entry.updateMany({
      where: { reserveId: id, type: 'EXPENSE' },
      data: { description: description('DEPOSIT', input.name), categoryId: input.categoryId },
    }),
    prisma.entry.updateMany({
      where: { reserveId: id, type: 'INCOME' },
      data: { description: description('WITHDRAW', input.name), categoryId: input.categoryId },
    }),
  ]);
  return toReserveDTO(await prisma.reserve.findUniqueOrThrow({ where: { id }, include }));
}

export async function deleteReserve(id: string): Promise<void> {
  const { count } = await prisma.reserve.deleteMany({ where: { id } });
  if (count === 0) throw notFound();
}

export async function addMovement(
  reserveId: string,
  input: { kind: MovementKind; amountCents: number; date: string },
): Promise<ReserveDTO> {
  if (input.date > todayISO()) throw badRequest('A data não pode ser no futuro');
  await prisma.$transaction(
    async (tx) => {
      const reserve = await tx.reserve.findUnique({ where: { id: reserveId }, include });
      if (!reserve) throw notFound();
      const balance = balanceOf(reserve.initialCents, reserve.entries);
      if (input.kind === 'WITHDRAW' && input.amountCents > balance) {
        throw badRequest(`Essa caixinha tem ${formatBRL(balance)} para resgatar`);
      }
      const date = parseISODate(input.date);
      await tx.entry.create({
        data: {
          type: input.kind === 'DEPOSIT' ? 'EXPENSE' : 'INCOME',
          description: description(input.kind, reserve.name),
          amountCents: input.amountCents,
          dueDate: date,
          monthKey: monthKeyOf(input.date),
          paid: true,
          paidAt: date,
          categoryId: reserve.categoryId,
          reserveId,
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  return toReserveDTO(await prisma.reserve.findUniqueOrThrow({ where: { id: reserveId }, include }));
}

export async function deleteMovement(reserveId: string, movementId: string): Promise<void> {
  const reserve = await prisma.reserve.findUnique({ where: { id: reserveId }, include });
  const movement = reserve?.entries.find((entry) => entry.id === movementId);
  if (!reserve || !movement) throw notFound();
  const remaining = reserve.entries.filter((entry) => entry.id !== movementId);
  if (balanceOf(reserve.initialCents, remaining) < 0) {
    throw badRequest('Exclua antes os resgates que usaram esse depósito');
  }
  await prisma.entry.delete({ where: { id: movementId } });
}
