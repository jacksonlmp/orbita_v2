import { randomUUID } from 'node:crypto';
import type { Card, CardPurchase, Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest } from '@/lib/http';
import { dateFor, parseISODate, toISODate, todayISO } from '@/lib/dates';
import { buildCardInstallments } from '@/domain/finance/cards';
import type { CardBrand, CardDTO, CardPurchaseDTO, InvoiceDTO } from '@/types/cards';
import { toEntryDTO } from './finance';

export const toCardDTO = (card: Card, usedCents: number): CardDTO => ({
  id: card.id,
  name: card.name,
  brand: card.brand as CardBrand,
  last4: card.last4,
  limitCents: card.limitCents,
  closingDay: card.closingDay,
  dueDay: card.dueDay,
  color: card.color,
  usedCents,
  availableCents: card.limitCents - usedCents,
});

export const toPurchaseDTO = (purchase: CardPurchase): CardPurchaseDTO => ({
  id: purchase.id,
  description: purchase.description,
  amountCents: purchase.amountCents,
  purchaseDate: toISODate(purchase.purchaseDate),
  invoiceMonth: purchase.invoiceMonth,
  installmentGroupId: purchase.installmentGroupId,
  installmentNumber: purchase.installmentNumber,
  installmentTotal: purchase.installmentTotal,
});

async function usedByCard(): Promise<Map<string, number>> {
  const grouped = await prisma.entry.groupBy({
    by: ['cardId'],
    where: { cardId: { not: null }, paid: false },
    _sum: { amountCents: true },
  });
  return new Map(grouped.map((group) => [group.cardId as string, group._sum.amountCents ?? 0]));
}

export async function listCards(): Promise<CardDTO[]> {
  const [cards, used] = await Promise.all([
    prisma.card.findMany({ orderBy: { createdAt: 'asc' } }),
    usedByCard(),
  ]);
  return cards.map((card) => toCardDTO(card, used.get(card.id) ?? 0));
}

export async function getCardDTO(id: string): Promise<CardDTO | null> {
  const card = await prisma.card.findUnique({ where: { id } });
  if (!card) return null;
  const used = await usedByCard();
  return toCardDTO(card, used.get(id) ?? 0);
}

export async function syncInvoice(cardId: string, month: string): Promise<void> {
  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card) return;
  const sum = await prisma.cardPurchase.aggregate({
    where: { cardId, invoiceMonth: month },
    _sum: { amountCents: true },
  });
  const total = sum._sum.amountCents ?? 0;
  const existing = await prisma.entry.findFirst({ where: { cardId, monthKey: month } });

  if (existing?.paid) {
    await prisma.entry.update({
      where: { id: existing.id },
      data: { description: `Fatura ${card.name}`, dueDate: dateFor(month, card.dueDay) },
    });
    return;
  }

  if (total === 0) {
    if (existing) await prisma.entry.delete({ where: { id: existing.id } });
    return;
  }

  const data = {
    description: `Fatura ${card.name}`,
    amountCents: total,
    dueDate: dateFor(month, card.dueDay),
  };
  if (existing) {
    await prisma.entry.update({ where: { id: existing.id }, data });
  } else {
    await prisma.entry.create({ data: { ...data, type: 'EXPENSE', monthKey: month, cardId } });
  }
}

async function assertInvoicesOpen(cardId: string, months: string[]): Promise<void> {
  const paid = await prisma.entry.findFirst({
    where: { cardId, monthKey: { in: months }, paid: true },
    select: { monthKey: true },
  });
  if (paid) throw badRequest(`A fatura de ${paid.monthKey} já está paga e não pode ser alterada`);
}

export async function syncAllInvoices(cardId: string): Promise<void> {
  const [purchaseMonths, entryMonths] = await Promise.all([
    prisma.cardPurchase.findMany({
      where: { cardId },
      select: { invoiceMonth: true },
      distinct: ['invoiceMonth'],
    }),
    prisma.entry.findMany({ where: { cardId }, select: { monthKey: true } }),
  ]);
  const months = new Set([
    ...purchaseMonths.map((p) => p.invoiceMonth),
    ...entryMonths.map((e) => e.monthKey),
  ]);
  for (const month of months) await syncInvoice(cardId, month);
}

export async function createPurchases(
  cardId: string,
  input: { description: string; totalCents: number; count: number; purchaseDate: string },
): Promise<number> {
  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card) return 0;
  const plan = buildCardInstallments({ ...input, closingDay: card.closingDay, dueDay: card.dueDay });
  const groupId = input.count > 1 ? randomUUID() : null;
  await assertInvoicesOpen(
    cardId,
    plan.map((item) => item.invoiceMonth),
  );
  await prisma.$transaction(
    plan.map((item) =>
      prisma.cardPurchase.create({
        data: {
          cardId,
          description: input.description,
          amountCents: item.amountCents,
          purchaseDate: parseISODate(input.purchaseDate),
          invoiceMonth: item.invoiceMonth,
          installmentGroupId: groupId,
          installmentNumber: groupId ? item.number : null,
          installmentTotal: groupId ? input.count : null,
        },
      }),
    ),
  );
  for (const item of plan) await syncInvoice(cardId, item.invoiceMonth);
  return plan.length;
}

export async function deletePurchase(id: string, scope: 'one' | 'following' | 'all'): Promise<number> {
  const purchase = await prisma.cardPurchase.findUnique({ where: { id } });
  if (!purchase) return 0;
  const where: Prisma.CardPurchaseWhereInput =
    !purchase.installmentGroupId || scope === 'one'
      ? { id }
      : scope === 'following'
        ? {
            installmentGroupId: purchase.installmentGroupId,
            installmentNumber: { gte: purchase.installmentNumber ?? 1 },
          }
        : { installmentGroupId: purchase.installmentGroupId };
  const affected = await prisma.cardPurchase.findMany({ where, select: { invoiceMonth: true } });
  await assertInvoicesOpen(purchase.cardId, [...new Set(affected.map((item) => item.invoiceMonth))]);
  const result = await prisma.cardPurchase.deleteMany({ where });
  for (const month of new Set(affected.map((item) => item.invoiceMonth))) {
    await syncInvoice(purchase.cardId, month);
  }
  return result.count;
}

export async function getInvoice(cardId: string, month: string): Promise<InvoiceDTO | null> {
  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card) return null;
  const [purchases, entry] = await Promise.all([
    prisma.cardPurchase.findMany({
      where: { cardId, invoiceMonth: month },
      orderBy: [{ purchaseDate: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.entry.findFirst({ where: { cardId, monthKey: month }, include: { category: true } }),
  ]);
  return {
    month,
    dueDate: toISODate(dateFor(month, card.dueDay)),
    totalCents: purchases.reduce((sum, purchase) => sum + purchase.amountCents, 0),
    entry: entry ? toEntryDTO(entry, todayISO()) : null,
    purchases: purchases.map(toPurchaseDTO),
  };
}
