import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';

const SYSTEM_CATEGORIES = [
  { key: 'FINANCING', name: 'Financiamento', color: '#F97316', entries: { loan: { kind: 'FINANCING' } } },
  { key: 'CARD', name: 'Cartões', color: '#8B5CF6', entries: { cardId: { not: null } } },
  { key: 'LOAN', name: 'Empréstimo', color: '#EF4444', entries: { loan: { kind: 'LOAN' } } },
  { key: 'INSURANCE', name: 'Seguro', color: '#14B8A6', entries: { insuranceId: { not: null } } },
] satisfies { key: string; name: string; color: string; entries: Prisma.EntryWhereInput }[];

type SystemCategory = (typeof SYSTEM_CATEGORIES)[number];

async function categoryId({ key, name, color }: SystemCategory, retry = true): Promise<string> {
  const current = await prisma.category.findFirst({ where: { systemKey: key } });
  if (current) return current.id;
  try {
    const sameName = await prisma.category.findFirst({ where: { name } });
    const category = sameName
      ? await prisma.category.update({ where: { id: sameName.id }, data: { systemKey: key } })
      : await prisma.category.create({ data: { name, color, systemKey: key } });
    return category.id;
  } catch (error) {
    if (retry && error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return categoryId({ key, name, color } as SystemCategory, false);
    }
    throw error;
  }
}

export async function ensureSystemCategories(): Promise<void> {
  for (const system of SYSTEM_CATEGORIES) {
    const id = await categoryId(system);
    await prisma.entry.updateMany({
      where: { AND: [system.entries, { OR: [{ categoryId: null }, { categoryId: { not: id } }] }] },
      data: { categoryId: id },
    });
  }
}
