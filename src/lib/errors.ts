import { Prisma } from '@prisma/client';
import { ZodError, type ZodIssue } from 'zod';

export interface ErrorBody {
  error: string;
  reason?: string;
  action?: string;
  code: string;
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public reason?: string,
    public action?: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string) => new HttpError(400, message);

export interface DescribedError {
  status: number;
  body: ErrorBody;
}

const RESTART = 'Pare o servidor (Ctrl+C) e rode npm run dev novamente.';
const MIGRATE = 'Rode npm run db:migrate e reinicie o servidor.';
const STALE_CLIENT = /reading '(findMany|findUnique|findFirst|create|update|upsert|delete|deleteMany|count)'/;

const FIELDS: Record<string, string> = {
  email: 'E-mail',
  password: 'Senha',
  currentPassword: 'Senha atual',
  confirmPassword: 'Confirmação de senha',
  amountCents: 'Valor',
  totalCents: 'Valor total',
  installmentCents: 'Valor da parcela',
  principalCents: 'Valor contratado',
  description: 'Descrição',
  name: 'Nome',
  title: 'Título',
  date: 'Data',
  dates: 'Datas das parcelas',
  dueDate: 'Vencimento',
  firstDueDate: 'Primeiro vencimento',
  startDate: 'Início',
  dayOfMonth: 'Dia do mês',
  startMonth: 'Mês inicial',
  endMonth: 'Mês final',
  categoryId: 'Categoria',
  installments: 'Parcelas',
  year: 'Ano',
  charges: 'Cobranças',
  km: 'Quilometragem',
  liters: 'Litros',
  kind: 'Tipo',
  vehicleId: 'Veículo',
};

const labelOf = (field: string) => FIELDS[field] ?? field;

const describeIssue = (issue: ZodIssue) => {
  const field = [...issue.path].reverse().find((part) => typeof part === 'string');
  return field ? `${labelOf(String(field))}: ${issue.message}` : issue.message;
};

const described = (status: number, code: string, error: string, reason?: string, action?: string) => ({
  status,
  body: { code, error, reason, action },
});

function describePrisma(error: Prisma.PrismaClientKnownRequestError): DescribedError | null {
  const target = error.meta?.target;
  const fields = (Array.isArray(target) ? target : []).map((field) => labelOf(String(field)));
  switch (error.code) {
    case 'P2002':
      return described(
        409,
        'DUPLICATE',
        'Este registro já existe',
        fields.length ? `Já há um cadastro com o mesmo: ${fields.join(', ')}.` : undefined,
        'Altere esses dados ou edite o registro existente.',
      );
    case 'P2003':
      return described(
        422,
        'MISSING_RELATION',
        'Não foi possível salvar',
        'O item vinculado (categoria, veículo, projeto etc.) não existe mais.',
        'Atualize a página e selecione o item novamente.',
      );
    case 'P2025':
      return described(
        404,
        'NOT_FOUND',
        'Registro não encontrado',
        'Ele pode ter sido excluído em outra aba.',
        'Atualize a página.',
      );
    case 'P2021':
    case 'P2022':
      return described(
        500,
        'OUTDATED_DATABASE',
        'O banco de dados está desatualizado',
        'Uma tabela ou coluna que o sistema usa ainda não existe.',
        MIGRATE,
      );
    default:
      return null;
  }
}

export function describeError(error: unknown, exposeDetails: boolean): DescribedError {
  if (error instanceof HttpError) {
    const codes: Record<number, string> = {
      401: 'UNAUTHENTICATED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'DUPLICATE',
      429: 'TOO_MANY_REQUESTS',
    };
    const code = codes[error.status] ?? 'BAD_REQUEST';
    return described(error.status, code, error.message, error.reason, error.action);
  }
  if (error instanceof ZodError) {
    return described(
      422,
      'INVALID_DATA',
      'Verifique os dados informados',
      [...new Set(error.issues.map(describeIssue))].join('; '),
    );
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const result = describePrisma(error);
    if (result) return result;
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return described(
      500,
      'DATABASE_UNAVAILABLE',
      'Não foi possível conectar ao banco de dados',
      'O banco está fora do ar ou o DATABASE_URL está ausente ou incorreto.',
      'Confira o DATABASE_URL no .env local ou nas variáveis de ambiente da Vercel.',
    );
  }
  if (
    error instanceof Prisma.PrismaClientValidationError ||
    (error instanceof TypeError && STALE_CLIENT.test(error.message))
  ) {
    return described(
      500,
      'OUTDATED_SERVER',
      'O servidor está desatualizado',
      'Ele provavelmente foi iniciado antes da última mudança no banco de dados.',
      RESTART,
    );
  }
  const detail = error instanceof Error ? error.message.trim().split('\n').pop() : String(error);
  return described(
    500,
    'INTERNAL',
    'Erro interno no servidor',
    exposeDetails ? detail : 'Uma falha inesperada interrompeu a operação.',
    'Veja os detalhes no terminal do servidor.',
  );
}
