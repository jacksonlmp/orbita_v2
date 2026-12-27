import { sortByPosition } from '@/domain/modules/order';
import { prisma } from '@/lib/db';
import { handle, json } from '@/lib/http';
import { MODULE_CATALOG, childKey } from '@/modules/registry';
import type { ModuleDTO } from '@/types/finance';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  const stored = await prisma.module.findMany();
  const byKey = new Map(stored.map((module) => [module.key, module]));
  const modules: ModuleDTO[] = MODULE_CATALOG.map((definition) => ({
    key: definition.key,
    name: definition.name,
    description: definition.description,
    icon: definition.icon,
    href: definition.href,
    children: (definition.children ?? []).map((child) => ({
      ...child,
      fixed: child.fixed ?? false,
      enabled: child.fixed ? true : (byKey.get(childKey(definition.key, child.key))?.enabled ?? true),
    })),
    implemented: definition.implemented,
    enabled: byKey.get(definition.key)?.enabled ?? definition.defaultEnabled,
  }));
  const positions = new Map(stored.map((module) => [module.key, module.position]));
  return json(sortByPosition(modules, positions));
});
