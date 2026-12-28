import { prisma } from '@/lib/db';
import { badRequest, handle, json, parseBody } from '@/lib/http';
import { MODULE_CATALOG, findModule } from '@/modules/registry';
import { moduleOrderSchema } from '@/lib/validators';
import { currentUserId } from '@/server/context';

export const PUT = handle(async (request: Request) => {
  const { keys } = await parseBody(request, moduleOrderSchema);
  const complete = keys.length === MODULE_CATALOG.length && MODULE_CATALOG.every((m) => keys.includes(m.key));
  if (!complete) throw badRequest('A ordem precisa conter todos os módulos');
  await prisma.$transaction(
    keys.map((key, position) =>
      prisma.module.upsert({
        where: { userId_key: { userId: currentUserId(), key } },
        update: { position },
        create: { key, position, enabled: findModule(key)?.defaultEnabled ?? false },
      }),
    ),
  );
  return json({ keys });
});
