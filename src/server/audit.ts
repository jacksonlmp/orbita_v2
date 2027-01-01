import { prisma } from '@/lib/db';
import type { RecordedWrite } from './context';
import { clientInfo } from './auth/request';
import type { AuditPageDTO } from '@/types/account';

const PAGE_SIZE = 20;

export async function recordAudit(
  request: Request,
  userId: string,
  action: string,
  detail: string | null = null,
): Promise<void> {
  const { ip, userAgent } = clientInfo(request);
  try {
    await prisma.auditLog.create({
      data: { userId, action, detail: detail?.slice(0, 200) ?? null, ip, userAgent },
    });
  } catch (error) {
    console.error('Falha ao registrar o audit log', error);
  }
}

type Rule = [pattern: RegExp, model: string | null, noun: string];

const RULES: Rule[] = [
  [/^\/api\/car\/fuel/, 'FuelEntry', 'abastecimento'],
  [/^\/api\/car\/insurance/, 'VehicleInsurance', 'seguro'],
  [/^\/api\/car\/maintenance/, 'Maintenance', 'manutenção'],
  [/^\/api\/car\/selected-vehicle/, null, 'veículo selecionado'],
  [/^\/api\/car\/taxes/, 'VehicleTax', 'IPVA / licenciamento'],
  [/^\/api\/car\/vehicles/, 'Vehicle', 'veículo'],
  [/^\/api\/cards\/[^/]+\/invoice/, 'Entry', 'fatura do cartão'],
  [/^\/api\/cards/, 'Card', 'cartão'],
  [/^\/api\/categories/, 'Category', 'categoria'],
  [/^\/api\/dashboard/, null, 'dashboard'],
  [/^\/api\/entries/, 'Entry', 'lançamento'],
  [/^\/api\/installments/, 'Entry', 'parcelamento'],
  [/^\/api\/list-items/, 'ListItem', 'item de lista'],
  [/^\/api\/habits\/[^/]+\/log/, null, 'marcação de hábito'],
  [/^\/api\/habits/, 'Habit', 'hábito'],
  [/^\/api\/lists\/[^/]+\/copy/, 'List', 'cópia de lista'],
  [/^\/api\/lists\/[^/]+\/items/, 'ListItem', 'item de lista'],
  [/^\/api\/lists\/[^/]+\/reset/, null, 'marcações da lista'],
  [/^\/api\/lists/, 'List', 'lista'],
  [/^\/api\/loans/, 'Loan', 'empréstimo ou financiamento'],
  [/^\/api\/modules\/order/, null, 'ordem dos módulos'],
  [/^\/api\/modules/, null, 'módulo'],
  [/^\/api\/projects\/boards/, 'Board', 'quadro'],
  [/^\/api\/projects\/cards\/move/, 'BoardCard', 'posição de cartão no quadro'],
  [/^\/api\/projects\/cards/, 'BoardCard', 'cartão do quadro'],
  [/^\/api\/projects\/columns\/move/, 'BoardColumn', 'posição de coluna'],
  [/^\/api\/projects\/columns/, 'BoardColumn', 'coluna'],
  [/^\/api\/projects\/milestones/, 'Milestone', 'marco'],
  [/^\/api\/projects\/notes/, 'Note', 'nota'],
  [/^\/api\/projects/, 'Project', 'projeto'],
  [/^\/api\/recurring/, 'Recurring', 'recorrência'],
  [/^\/api\/reserves\/[^/]+\/movements/, 'Entry', 'movimentação de reserva'],
  [/^\/api\/reserves/, 'Reserve', 'caixinha'],
  [/^\/api\/settings/, null, 'saldo'],
  [/^\/api\/todos\/complete/, null, 'conclusão de tarefa'],
  [/^\/api\/todos\/tags/, 'Tag', 'etiqueta'],
  [/^\/api\/todos\/tasks/, 'Task', 'tarefa'],
  [/^\/api\/vale\/categories/, 'ValeCategory', 'categoria do vale'],
  [/^\/api\/vale\/credits/, 'ValeCredit', 'crédito do vale'],
  [/^\/api\/vale\/expenses/, 'ValeExpense', 'gasto do vale'],
  [/^\/api\/vale/, null, 'valor mensal do vale'],
];

const VERBS: Record<string, string> = { POST: 'Criou', PUT: 'Alterou', PATCH: 'Editou', DELETE: 'Excluiu' };

export function describeRequest(method: string, path: string, writes: RecordedWrite[]) {
  const rule = RULES.find(([pattern]) => pattern.test(path));
  const verb = VERBS[method] ?? method;
  if (!rule) return { action: `${verb} ${path}`, detail: null };
  const [, model, noun] = rule;
  const detail = writes.find((write) => write.model === model && write.label)?.label ?? null;
  return { action: `${verb} ${noun}`, detail };
}

export async function listAudit(userId: string, page: number): Promise<AuditPageDTO> {
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.auditLog.count({ where: { userId } }),
  ]);
  return {
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
    items: items.map((item) => ({
      id: item.id,
      action: item.action,
      detail: item.detail,
      ip: item.ip,
      userAgent: item.userAgent,
      createdAt: item.createdAt.toISOString(),
    })),
  };
}
