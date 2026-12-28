import type { ValeCategory, ValeCredit, ValeExpense } from '@prisma/client';
import { prisma } from '@/lib/db';
import { toISODate } from '@/lib/dates';
import type { ValeCategoryDTO, ValeCreditDTO, ValeExpenseDTO, ValeSummaryDTO } from '@/types/cards';
import { currentUserId } from './context';

const MONTHLY_KEY = 'valeMonthlyCents';
const DEFAULT_MONTHLY = 125000;

const DEFAULT_CATEGORIES = [
  { name: 'Alimentação', color: '#22C55E' },
  { name: 'Home Office', color: '#3B82F6' },
  { name: 'Gasolina', color: '#F59E0B' },
];

export const toValeCategoryDTO = (category: ValeCategory): ValeCategoryDTO => ({
  id: category.id,
  name: category.name,
  color: category.color,
});

export const toValeExpenseDTO = (expense: ValeExpense & { category: ValeCategory }): ValeExpenseDTO => ({
  id: expense.id,
  description: expense.description,
  amountCents: expense.amountCents,
  date: toISODate(expense.date),
  monthKey: expense.monthKey,
  category: toValeCategoryDTO(expense.category),
});

export const toValeCreditDTO = (credit: ValeCredit): ValeCreditDTO => ({
  id: credit.id,
  amountCents: credit.amountCents,
  date: toISODate(credit.date),
  monthKey: credit.monthKey,
});

export async function ensureValeDefaults(): Promise<void> {
  if ((await prisma.valeCategory.count()) > 0) return;
  for (const category of DEFAULT_CATEGORIES) {
    await prisma.valeCategory.upsert({
      where: { userId_name: { userId: currentUserId(), name: category.name } },
      update: {},
      create: category,
    });
  }
}

export async function getValeMonthly(): Promise<number> {
  const setting = await prisma.setting.findUnique({
    where: { userId_key: { userId: currentUserId(), key: MONTHLY_KEY } },
  });
  return setting ? Number(setting.value) || DEFAULT_MONTHLY : DEFAULT_MONTHLY;
}

export async function setValeMonthly(cents: number): Promise<void> {
  await prisma.setting.upsert({
    where: { userId_key: { userId: currentUserId(), key: MONTHLY_KEY } },
    update: { value: String(cents) },
    create: { key: MONTHLY_KEY, value: String(cents) },
  });
}

export async function getValeSummary(month: string): Promise<ValeSummaryDTO> {
  await ensureValeDefaults();
  const [monthlyCents, credits, categories, expenses] = await Promise.all([
    getValeMonthly(),
    prisma.valeCredit.findMany({ where: { monthKey: month }, orderBy: { date: 'asc' } }),
    prisma.valeCategory.findMany({ orderBy: { name: 'asc' } }),
    prisma.valeExpense.findMany({
      where: { monthKey: month },
      include: { category: true },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    }),
  ]);
  const receivedCents = credits.reduce((sum, credit) => sum + credit.amountCents, 0);
  const spentCents = expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
  return {
    month,
    monthlyCents,
    receivedCents,
    credits: credits.map(toValeCreditDTO),
    spentCents,
    remainingCents: receivedCents - spentCents,
    byCategory: categories.map((category) => ({
      category: toValeCategoryDTO(category),
      spentCents: expenses
        .filter((expense) => expense.categoryId === category.id)
        .reduce((sum, e) => sum + e.amountCents, 0),
    })),
    expenses: expenses.map(toValeExpenseDTO),
  };
}
