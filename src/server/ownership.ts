import { Prisma, type PrismaClient } from '@prisma/client';
import { HttpError } from '@/lib/errors';
import { currentUserId, requestContext } from './context';

type Data = Record<string, unknown>;
type Model = (typeof Prisma.dmmf.datamodel.models)[number];

const models = new Map<string, Model>(Prisma.dmmf.datamodel.models.map((model) => [model.name, model]));

export const OWNED_MODELS = Prisma.dmmf.datamodel.models
  .filter((model) => model.fields.some((field) => field.name === 'userId'))
  .map((model) => model.name)
  .filter((name) => !['Session', 'PasswordReset', 'AuditLog'].includes(name));

const owned = new Set(OWNED_MODELS);

const FILTERED = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
  'update',
  'updateMany',
  'updateManyAndReturn',
  'delete',
  'deleteMany',
  'upsert',
]);

export const delegateName = (model: string) => model[0].toLowerCase() + model.slice(1);

const asList = (value: unknown): Data[] => (Array.isArray(value) ? value : [value]) as Data[];

const labelOf = (record: unknown) => {
  const data = (record ?? {}) as Data;
  const label = data.description ?? data.title ?? data.name;
  return typeof data.title === 'string' ? data.title : typeof label === 'string' ? label : null;
};

export function scopedClient(base: PrismaClient): PrismaClient {
  async function assertOwned(model: string, id: string, userId: string) {
    const delegate = (base as unknown as Record<string, { count(args: unknown): Promise<number> }>)[
      delegateName(model)
    ];
    if ((await delegate.count({ where: { id, userId } })) === 0) {
      throw new HttpError(404, 'Registro não encontrado');
    }
  }

  async function ownData(model: string, data: Data, userId: string, creating: boolean): Promise<Data> {
    const result: Data = { ...data };
    delete result.userId;
    if (creating) result.userId = userId;

    for (const field of models.get(model)!.fields) {
      if (field.kind !== 'object' || !owned.has(field.type)) continue;

      for (const column of field.relationFromFields ?? []) {
        const value = result[column];
        if (typeof value === 'string') await assertOwned(field.type, value, userId);
      }

      const nested = result[field.name] as Data | undefined;
      if (!nested) continue;
      const next: Data = {};
      for (const [operation, value] of Object.entries(nested)) {
        if (operation === 'create') {
          const items = await Promise.all(
            asList(value).map((item) => ownData(field.type, item, userId, true)),
          );
          next.create = Array.isArray(value) ? items : items[0];
        } else if (operation === 'connect' || operation === 'set') {
          const items = asList(value).map((item) => ({ ...item, userId }));
          next[operation] = Array.isArray(value) ? items : items[0];
        } else {
          throw new Error(`Escrita aninhada não suportada: ${operation}`);
        }
      }
      result[field.name] = next;
    }
    return result;
  }

  return base.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!owned.has(model)) return query(args);
          const userId = currentUserId();
          const next = { ...(args as Data) };

          if (FILTERED.has(operation)) {
            next.where = { ...(next.where as Data | undefined), userId };
          } else if (operation !== 'create' && operation !== 'createMany') {
            throw new Error(`Operação não suportada: ${operation}`);
          }

          if (operation === 'create' || operation === 'update' || operation === 'updateMany') {
            next.data = await ownData(model, next.data as Data, userId, operation === 'create');
          } else if (operation === 'createMany') {
            next.data = await Promise.all(
              asList(next.data).map((item) => ownData(model, item, userId, true)),
            );
          } else if (operation === 'upsert') {
            next.create = await ownData(model, next.create as Data, userId, true);
            next.update = await ownData(model, next.update as Data, userId, false);
          }

          const result = await query(next as typeof args);
          if (operation === 'create' || operation === 'update' || operation === 'delete') {
            requestContext()?.writes.push({ model, label: labelOf(result) });
          }
          return result;
        },
      },
    },
  }) as unknown as PrismaClient;
}
