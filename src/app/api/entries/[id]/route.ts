import { prisma } from '@/lib/db';
import { badRequest, handle, json, notFound, parseBody } from '@/lib/http';
import { entryUpdateSchema } from '@/lib/validators';
import { deleteEntry, toEntryDTO, updateEntry } from '@/server/finance';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseBody(request, entryUpdateSchema);
  const current = await prisma.entry.findUnique({ where: { id } });
  if (!current) throw notFound();
  if (current.reserveId) throw badRequest('Movimentação de reserva: altere no módulo Reservas');
  const editsDetails = Object.keys(body).some((field) => field !== 'paid' && field !== 'paidAmountCents');
  if (current.loanId && editsDetails) {
    throw badRequest('Parcela de empréstimo: altere o empréstimo');
  }
  if (current.cardId && editsDetails) {
    throw badRequest('Fatura de cartão: altere as compras do cartão');
  }
  if (current.vehicleTaxId && editsDetails) {
    throw badRequest('Parcela de imposto do veículo: altere no módulo Carro');
  }
  if (current.insuranceId && editsDetails) {
    throw badRequest('Parcela de seguro: altere no módulo Carro');
  }
  const updated = await updateEntry(id, body);
  if (!updated) throw notFound();
  const entry = await prisma.entry.findUniqueOrThrow({ where: { id }, include: { category: true } });
  return json(toEntryDTO(entry));
});

export const DELETE = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const scope = new URL(request.url).searchParams.get('scope') ?? 'one';
  if (scope !== 'one' && scope !== 'following' && scope !== 'all') throw badRequest('Escopo inválido');
  const entry = await prisma.entry.findUnique({ where: { id } });
  if (!entry) throw notFound();
  if (entry.reserveId) throw badRequest('Movimentação de reserva: altere no módulo Reservas');
  if (entry.loanId) throw badRequest('Parcela de empréstimo: exclua o empréstimo');
  if (entry.vehicleTaxId) throw badRequest('Parcela de imposto do veículo: exclua no módulo Carro');
  if (entry.insuranceId) throw badRequest('Parcela de seguro: exclua no módulo Carro');
  if (entry.cardId) throw badRequest('Fatura de cartão: exclua as compras ou o cartão');
  if (entry.recurringId) throw badRequest('Lançamento recorrente: encerre a recorrência para remover');
  const deleted = await deleteEntry(id, scope);
  return json({ deleted });
});
