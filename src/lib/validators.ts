import { z } from 'zod';
import { BANNER_THEMES, WIDGET_IDS, type BannerTheme, type WidgetSize } from '@/domain/dashboard/layout';
import { HABIT_MOMENTS } from '@/types/habits';
import { LIST_TYPES } from '@/types/lists';
import { isISODate, isMonthKey, parseISODate } from './dates';

const isoDate = z.string().refine(isISODate, 'Data inválida');
const monthKey = z.string().refine(isMonthKey, 'Mês inválido');
const entryType = z.enum(['INCOME', 'EXPENSE']);
const amountCents = z.number().int().positive('Informe um valor maior que zero').max(100_000_000_00);
const description = z.string().trim().min(1, 'Informe uma descrição').max(120);
const categoryId = z.string().min(1).nullable().optional();

export const entryCreateSchema = z.object({
  type: entryType,
  description,
  amountCents,
  dueDate: isoDate,
  categoryId,
  paid: z.boolean().optional(),
});

export const entryUpdateSchema = z.object({
  description: description.optional(),
  amountCents: amountCents.optional(),
  dueDate: isoDate.optional(),
  categoryId,
  paid: z.boolean().optional(),
  paidAmountCents: amountCents.optional(),
});

export const installmentCreateSchema = z
  .object({
    description,
    totalCents: amountCents,
    count: z.number().int().min(2, 'Mínimo de 2 parcelas').max(60, 'Máximo de 60 parcelas'),
    firstDueDate: isoDate,
    categoryId,
    paidInstallments: z.number().int().min(0).default(0),
  })
  .refine((value) => value.paidInstallments <= value.count, {
    message: 'As parcelas já pagas não podem passar do total de parcelas',
    path: ['paidInstallments'],
  });

export const recurringCreateSchema = z.object({
  type: entryType,
  description,
  amountCents,
  dayOfMonth: z.number().int().min(1).max(31),
  startMonth: monthKey,
  endMonth: monthKey.nullable().optional(),
  categoryId,
});

export const recurringUpdateSchema = z.object({
  description: description.optional(),
  amountCents: amountCents.optional(),
  dayOfMonth: z.number().int().min(1).max(31).optional(),
  endMonth: monthKey.nullable().optional(),
  categoryId,
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Informe um nome').max(40),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida'),
});

export const settingsSchema = z.object({
  balanceCents: z.number().int().min(-100_000_000_00).max(100_000_000_00),
});

export const moduleUpdateSchema = z.object({ enabled: z.boolean() });

export const moduleOrderSchema = z.object({ keys: z.array(z.string()).max(50) });

export const monthQuerySchema = monthKey;

export const cardSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do cartão').max(40),
  brand: z.enum(['VISA', 'MASTERCARD', 'ELO', 'AMEX', 'HIPERCARD', 'OTHER']),
  last4: z
    .string()
    .regex(/^\d{4}$/, 'Informe os 4 últimos dígitos')
    .nullable()
    .optional(),
  limitCents: z.number().int().positive('Informe o limite total').max(100_000_000_00),
  closingDay: z.number().int().min(1).max(31).optional(),
  dueDay: z.number().int().min(1).max(31),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida'),
});

export const invoiceSchema = z.object({ amountCents });

export const valeExpenseSchema = z.object({
  categoryId: z.string().min(1, 'Selecione uma categoria'),
  description,
  amountCents,
  date: isoDate,
});

export const valeCreditSchema = z.object({
  amountCents,
  date: isoDate,
});

export const valeSettingsSchema = z.object({
  monthlyCents: z.number().int().positive('Informe um valor maior que zero').max(100_000_000_00),
});

export const loanSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe o nome do empréstimo').max(60),
    principalCents: z.number().int().positive('Informe o valor total do empréstimo').max(100_000_000_00),
    interestRate: z.number().min(0, 'Juros inválidos').max(100, 'Juros inválidos').nullable(),
    installments: z.number().int().min(1, 'Informe o número de parcelas').max(480),
    installmentCents: z.number().int().positive('Informe o valor da parcela').max(100_000_000_00),
    firstDueDate: isoDate,
    kind: z.enum(['LOAN', 'FINANCING']).default('LOAN'),
    paidInstallments: z.number().int().min(0).default(0),
  })
  .refine((value) => value.paidInstallments <= value.installments, {
    message: 'As parcelas já pagas não podem passar do total de parcelas',
    path: ['paidInstallments'],
  });

export const loanUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do empréstimo').max(60),
  principalCents: z.number().int().positive('Informe o valor total do empréstimo').max(100_000_000_00),
  interestRate: z.number().min(0, 'Juros inválidos').max(100, 'Juros inválidos').nullable(),
  installmentCents: z.number().int().positive('Informe o valor da parcela').max(100_000_000_00),
  nextDueDate: isoDate.optional(),
});

const optionalInt = (label: string) =>
  z
    .number()
    .int(`${label} inválido`)
    .min(0, `${label} inválido`)
    .max(10_000_000, `${label} inválido`)
    .nullable();

export const vehicleSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do veículo').max(60),
  brand: z.string().trim().min(1, 'Informe a marca').max(40),
  model: z.string().trim().min(1, 'Informe o modelo').max(60),
  year: z.number().int().min(1950, 'Ano inválido').max(2100, 'Ano inválido').nullable(),
  plate: z
    .string()
    .trim()
    .max(10)
    .transform((value) => value.toUpperCase())
    .nullable(),
  currentKm: z.number().int().min(0, 'Quilometragem inválida').max(10_000_000),
});

export const maintenanceSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título').max(80),
  description: z.string().trim().max(1000).nullable(),
  amountCents: z.number().int().min(0, 'Valor inválido').max(100_000_000_00),
  date: isoDate,
  km: optionalInt('Quilometragem'),
});

export const fuelSchema = z.object({
  amountCents: z.number().int().positive('Informe o valor gasto').max(100_000_000_00),
  date: isoDate,
  liters: z.number().positive('Litros inválidos').max(1000).nullable(),
  km: optionalInt('Quilometragem'),
});

export const selectedVehicleSchema = z.object({ id: z.string().min(1) });

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Informe o nome da tarefa').max(200),
  description: z.string().trim().max(4000).nullable(),
  date: isoDate,
  deadline: isoDate.nullable(),
  priority: z.number().int().min(1).max(4),
  tagIds: z.array(z.string().min(1)).max(20),
  repeatDays: z.array(z.number().int().min(0).max(6)).max(7),
});

export const taskCompleteSchema = z.object({
  taskId: z.string().min(1),
  day: isoDate,
  done: z.boolean(),
});

export const taskMoveSchema = z.object({ date: isoDate });

export const tagSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome da etiqueta').max(24),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor inválida'),
});

const MAX_RANGE_DAYS = 400;

export const rangeQuerySchema = z
  .object({ from: isoDate, to: isoDate })
  .refine((range) => range.from <= range.to, 'Período inválido')
  .refine(
    (range) =>
      (parseISODate(range.to).getTime() - parseISODate(range.from).getTime()) / 86_400_000 < MAX_RANGE_DAYS,
    `Período máximo de ${MAX_RANGE_DAYS} dias`,
  );

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor inválida');

export const projectSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe o nome do projeto').max(80),
    description: z.string().trim().max(4000).nullable(),
    color: hexColor,
    status: z.enum(['ACTIVE', 'PAUSED', 'DONE', 'ARCHIVED']).default('ACTIVE'),
    startDate: isoDate.nullable(),
    dueDate: isoDate.nullable(),
  })
  .refine((value) => !value.startDate || !value.dueDate || value.startDate <= value.dueDate, {
    message: 'O prazo não pode ser anterior ao início',
    path: ['dueDate'],
  });

export const noteCreateSchema = z.object({
  projectId: z.string().min(1, 'Selecione um projeto'),
  title: z.string().trim().min(1, 'Informe o título da nota').max(120),
  content: z.string().max(200_000).default(''),
  pinned: z.boolean().default(false),
});

export const noteUpdateSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título da nota').max(120).optional(),
  content: z.string().max(200_000).optional(),
  pinned: z.boolean().optional(),
});

export const boardCreateSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(1, 'Informe o nome do quadro').max(60),
});

export const boardUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do quadro').max(60),
});

export const columnCreateSchema = z.object({
  boardId: z.string().min(1),
  name: z.string().trim().min(1, 'Informe o nome da coluna').max(40),
  isDone: z.boolean().default(false),
});

export const columnUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome da coluna').max(40).optional(),
  isDone: z.boolean().optional(),
});

export const columnMoveSchema = z.object({ columnId: z.string().min(1), index: z.number().int().min(0) });

export const cardCreateSchema = z.object({
  columnId: z.string().min(1),
  title: z.string().trim().min(1, 'Informe o título do cartão').max(200),
  description: z.string().trim().max(4000).nullable().default(null),
  priority: z.number().int().min(1).max(4).default(4),
  dueDate: isoDate.nullable().default(null),
  noteId: z.string().min(1).nullable().default(null),
  tagIds: z.array(z.string().min(1)).max(20).default([]),
});

export const cardUpdateSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título do cartão').max(200).optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  priority: z.number().int().min(1).max(4).optional(),
  dueDate: isoDate.nullable().optional(),
  noteId: z.string().min(1).nullable().optional(),
  tagIds: z.array(z.string().min(1)).max(20).optional(),
});

export const cardMoveSchema = z.object({
  cardId: z.string().min(1),
  columnId: z.string().min(1),
  index: z.number().int().min(0),
});

export const milestoneSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(1, 'Informe o título do marco').max(120),
  date: isoDate,
  done: z.boolean().default(false),
});

export const milestoneUpdateSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título do marco').max(120).optional(),
  date: isoDate.optional(),
  done: z.boolean().optional(),
});

const taxChargeSchema = z.object({
  kind: z.enum(['IPVA', 'LICENSING', 'FIRE']),
  totalCents: amountCents,
  dates: z.array(isoDate).min(1, 'Informe a data').max(12),
});

export const vehicleTaxSchema = z.object({
  year: z.number().int().min(2000, 'Ano inválido').max(2100, 'Ano inválido'),
  charges: z
    .array(taxChargeSchema)
    .min(1, 'Informe ao menos um valor')
    .max(3)
    .refine((charges) => new Set(charges.map((c) => c.kind)).size === charges.length, 'Cobrança repetida'),
});

export const vehicleTaxUpdateSchema = z.object({
  year: z.number().int().min(2000, 'Ano inválido').max(2100, 'Ano inválido'),
  totalCents: amountCents,
  dates: z.array(isoDate).min(1, 'Informe a data').max(12),
});

const personName = z.string().trim().min(2, 'Informe seu nome').max(80);
const email = z.string().trim().toLowerCase().email('E-mail inválido').max(200);
const newPassword = z
  .string()
  .min(8, 'Use pelo menos 8 caracteres')
  .max(128, 'Use no máximo 128 caracteres')
  .refine((value) => /\p{L}/u.test(value) && /\d/.test(value), 'Use letras e números');

const matching = (value: { password: string; confirmPassword: string }) =>
  value.password === value.confirmPassword;
const mismatch = { message: 'As senhas não conferem', path: ['confirmPassword'] };

export const registerSchema = z
  .object({ name: personName, email, password: newPassword, confirmPassword: z.string() })
  .refine(matching, mismatch);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Informe a senha').max(128),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ token: z.string().min(1).max(200), password: newPassword, confirmPassword: z.string() })
  .refine(matching, mismatch);

export const profileSchema = z.object({ name: personName });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual').max(128),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(matching, mismatch);

export const dashboardLayoutSchema = z.object({
  banner: z.object({
    title: z.string().trim().max(120),
    showGreeting: z.boolean(),
    showSummary: z.boolean(),
    showArt: z.boolean(),
    theme: z.enum(Object.keys(BANNER_THEMES) as [BannerTheme, ...BannerTheme[]]),
    image: z
      .string()
      .max(1_500_000, 'A imagem é grande demais')
      .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/, 'Imagem inválida')
      .nullable(),
  }),
  widgets: z
    .array(
      z.object({
        id: z.enum(WIDGET_IDS),
        visible: z.boolean(),
        size: z
          .number()
          .refine((value): value is WidgetSize => [3, 4, 6, 8, 12].includes(value), 'Tamanho inválido'),
      }),
    )
    .max(WIDGET_IDS.length),
});

const optionalText = (max: number) => z.string().trim().max(max).nullable();

const insuranceFields = z.object({
  insurer: z.string().trim().min(1, 'Informe a seguradora').max(60),
  policyNumber: optionalText(40),
  assistancePhone: optionalText(30),
  startDate: isoDate,
  endDate: isoDate,
  premiumCents: amountCents,
  deductibleCents: z.number().int().min(0).max(100_000_000_00).nullable(),
  coverage: optionalText(1000),
});

const validTerm = (value: { startDate: string; endDate: string }) => value.startDate <= value.endDate;
const invalidTerm = { message: 'O fim da vigência não pode ser anterior ao início', path: ['endDate'] };

export const insuranceSchema = insuranceFields
  .extend({
    installments: z.number().int().min(1, 'Informe as parcelas').max(24, 'Máximo de 24 parcelas'),
    paidInstallments: z.number().int().min(0).default(0),
    nextDueDate: isoDate,
  })
  .refine(validTerm, invalidTerm)
  .refine((value) => value.paidInstallments <= value.installments, {
    message: 'As parcelas já pagas não podem passar do total de parcelas',
    path: ['paidInstallments'],
  });

export const insuranceUpdateSchema = insuranceFields
  .extend({ nextDueDate: isoDate.optional() })
  .refine(validTerm, invalidTerm);

export const reserveSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome da caixinha').max(60),
  bank: z.string().trim().min(1, 'Informe o banco').max(40),
  color: hexColor,
  categoryId: z.string().min(1, 'Selecione uma categoria'),
  initialCents: z.number().int().min(0, 'Valor inválido').max(100_000_000_00),
});

export const reserveMovementSchema = z.object({
  kind: z.enum(['DEPOSIT', 'WITHDRAW']),
  amountCents,
  date: isoDate,
});

const itemTitle = z.string().trim().min(1, 'Escreva o item').max(200);
const itemTarget = z.number().int().min(2, 'A meta precisa ser 2 ou mais').max(100_000).nullable();
const itemQuantity = z.string().trim().max(30).nullable();

export const listSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome da lista').max(80),
  type: z.enum(LIST_TYPES),
  color: hexColor,
  dueDate: isoDate.nullable(),
});

export const listItemSchema = z.object({
  title: itemTitle,
  parentId: z.string().min(1).nullable().optional(),
  quantity: itemQuantity.optional(),
  target: itemTarget.optional(),
});

export const listItemUpdateSchema = z.object({
  title: itemTitle.optional(),
  quantity: itemQuantity.optional(),
  target: itemTarget.optional(),
  current: z.number().int().min(0).max(100_000).optional(),
  done: z.boolean().optional(),
  move: z.enum(['up', 'down']).optional(),
});

export const habitSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe o nome').max(80),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7),
    timesPerWeek: z.number().int().min(1).max(7).nullable(),
    moment: z.enum(HABIT_MOMENTS),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida'),
    startDate: isoDate,
  })
  .refine((habit) => habit.weekdays.length > 0 || habit.timesPerWeek !== null, {
    message: 'Escolha pelo menos um dia',
    path: ['weekdays'],
  });

export const habitLogSchema = z.object({ day: isoDate, done: z.boolean() });
