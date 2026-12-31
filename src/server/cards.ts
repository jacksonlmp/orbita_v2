import type { Card } from '@prisma/client';
import { prisma } from '@/lib/db';
import { badRequest } from '@/lib/http';
import { dateFor, toISODate, todayISO } from '@/lib/dates';
import type { CardBrand, CardDTO, InvoiceDTO } from '@/types/cards';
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

export async function syncInvoiceDetails(cardId: string): Promise<void> {
  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card) return;
  const entries = await prisma.entry.findMany({ where: { cardId }, select: { id: true, monthKey: true } });
  await prisma.$transaction(
    entries.map((entry) =>
      prisma.entry.update({
        where: { id: entry.id },
        data: { description: `Fatura ${card.name}`, dueDate: dateFor(entry.monthKey, card.dueDay) },
      }),
    ),
  );
}

async function findOpenInvoice(cardId: string, month: string) {
  const entry = await prisma.entry.findFirst({ where: { cardId, monthKey: month } });
  if (entry?.paid) throw badRequest('Essa fatura já está paga. Reabra antes de alterar.');
  return entry;
}

export async function setInvoice(cardId: string, month: string, amountCents: number): Promise<boolean> {
  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card) return false;
  const existing = await findOpenInvoice(cardId, month);
  const data = { description: `Fatura ${card.name}`, amountCents, dueDate: dateFor(month, card.dueDay) };
  if (existing) {
    await prisma.entry.update({ where: { id: existing.id }, data });
  } else {
    await prisma.entry.create({ data: { ...data, type: 'EXPENSE', monthKey: month, cardId } });
  }
  return true;
}

export async function deleteInvoice(cardId: string, month: string): Promise<boolean> {
  const existing = await findOpenInvoice(cardId, month);
  if (!existing) return false;
  await prisma.entry.delete({ where: { id: existing.id } });
  return true;
}

export async function getInvoice(cardId: string, month: string): Promise<InvoiceDTO | null> {
  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card) return null;
  const entry = await prisma.entry.findFirst({
    where: { cardId, monthKey: month },
    include: { category: true },
  });
  return {
    month,
    dueDate: toISODate(dateFor(month, card.dueDay)),
    totalCents: entry ? (entry.originalAmountCents ?? entry.amountCents) : 0,
    entry: entry ? toEntryDTO(entry, todayISO()) : null,
  };
}
