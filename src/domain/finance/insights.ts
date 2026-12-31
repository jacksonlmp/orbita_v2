import { formatBRL } from '@/lib/money';
import type { InsightDTO, ReportDTO } from '@/types/finance';

export type ReportData = Omit<ReportDTO, 'insights'>;

const share = (part: number, total: number) => Math.round((part / total) * 100);

export function buildInsights(data: ReportData): InsightDTO[] {
  const { spentCents, incomeCents, changePct } = data;
  const insights: InsightDTO[] = [];
  const add = (id: string, tone: InsightDTO['tone'], title: string, message: string) =>
    insights.push({ id, tone, title, message });

  if (data.overdueCount > 0) {
    add(
      'overdue',
      'warn',
      'Contas atrasadas',
      `${data.overdueCount} conta(s) deste mês passaram do vencimento.`,
    );
  }

  for (const invoice of data.partialInvoices) {
    const missing = invoice.invoiceCents - invoice.paidCents;
    add(
      `partial-invoice-${invoice.id}`,
      'warn',
      `${invoice.name} não foi paga por completo`,
      `Você pagou ${formatBRL(invoice.paidCents)} de ${formatBRL(invoice.invoiceCents)}. Faltaram ${formatBRL(missing)} (${share(missing, invoice.invoiceCents)}%), que podem voltar com juros na próxima fatura.`,
    );
  }

  if (incomeCents > 0 && spentCents > incomeCents) {
    add(
      'deficit',
      'warn',
      'Gastos acima das receitas',
      `Os gastos passam as receitas em ${formatBRL(spentCents - incomeCents)}.`,
    );
  } else if (incomeCents > 0 && spentCents > 0) {
    add(
      'surplus',
      'good',
      'Mês no positivo',
      `Sobram ${formatBRL(incomeCents - spentCents)}, ${share(incomeCents - spentCents, incomeCents)}% das receitas.`,
    );
  }

  if (spentCents === 0) return insights;

  if (changePct !== null && Math.abs(changePct) >= 10) {
    const up = changePct > 0;
    add(
      'change',
      up ? 'warn' : 'good',
      up ? 'Gastos em alta' : 'Gastos em queda',
      `${Math.round(Math.abs(changePct))}% ${up ? 'acima' : 'abaixo'} do mês anterior (${formatBRL(data.previousSpentCents)}).`,
    );
  }

  const named = data.categories.filter((category) => category.id !== null);
  const [top] = named;
  if (top && share(top.amountCents, spentCents) >= 30) {
    add(
      'top-category',
      'info',
      `${top.name} lidera os gastos`,
      `${formatBRL(top.amountCents)}, ${share(top.amountCents, spentCents)}% do total do mês.`,
    );
  }

  const [grown] = named
    .map((category) => ({ ...category, increase: category.amountCents - category.previousCents }))
    .filter((category) => category.previousCents > 0 && category.increase >= 5_000)
    .filter((category) => category.increase / category.previousCents >= 0.2)
    .sort((a, b) => b.increase - a.increase);
  if (grown) {
    add(
      'category-growth',
      'warn',
      `${grown.name} cresceu`,
      `${formatBRL(grown.increase)} a mais que no mês anterior.`,
    );
  }

  if (share(data.installmentCents, spentCents) >= 30) {
    add(
      'installments',
      'warn',
      'Parcelas pesando no mês',
      `Parcelas, empréstimos e seguros somam ${formatBRL(data.installmentCents)}, ${share(data.installmentCents, spentCents)}% dos gastos.`,
    );
  }

  if (data.recurringCents > 0) {
    add(
      'recurring',
      'info',
      'Gastos recorrentes',
      `${formatBRL(data.recurringCents)} se repetem todo mês, ${share(data.recurringCents, spentCents)}% dos gastos.`,
    );
  }

  if (data.savedCents > 0) {
    add('saved', 'good', 'Dinheiro guardado', `Você colocou ${formatBRL(data.savedCents)} nas reservas.`);
  }

  return insights;
}
