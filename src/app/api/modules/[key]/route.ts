import { prisma } from '@/lib/db';
import { badRequest, handle, json, notFound, parseBody } from '@/lib/http';
import { MODULE_CATALOG, findModule, findSubmodule } from '@/modules/registry';
import { moduleUpdateSchema } from '@/lib/validators';
import { currentUserId } from '@/server/context';

type Context = { params: Promise<{ key: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { key } = await params;
  const definition = findModule(key) ?? findSubmodule(key);
  if (!definition) throw notFound('Módulo não encontrado');
  if ('child' in definition && definition.child.fixed)
    throw badRequest('Este submódulo é fixo e não pode ser desativado');
  const body = await parseBody(request, moduleUpdateSchema);
  const index = MODULE_CATALOG.findIndex((module) => module.key === key);
  const position = index >= 0 ? index : await prisma.module.count();
  const saved = await prisma.module.upsert({
    where: { userId_key: { userId: currentUserId(), key } },
    update: { enabled: body.enabled },
    create: { key, enabled: body.enabled, position },
  });
  return json({ key: saved.key, enabled: saved.enabled });
});
