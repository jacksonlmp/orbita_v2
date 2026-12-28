import { prisma } from '@/lib/db';
import { mergeLayout, type DashboardLayout } from '@/domain/dashboard/layout';
import { currentUserId } from './context';

const KEY = 'dashboardLayout';

export async function getDashboardLayout(): Promise<DashboardLayout> {
  const setting = await prisma.setting.findUnique({
    where: { userId_key: { userId: currentUserId(), key: KEY } },
  });
  return mergeLayout(setting ? (JSON.parse(setting.value) as DashboardLayout) : null);
}

export async function saveDashboardLayout(layout: DashboardLayout): Promise<void> {
  const value = JSON.stringify(layout);
  await prisma.setting.upsert({
    where: { userId_key: { userId: currentUserId(), key: KEY } },
    update: { value },
    create: { key: KEY, value },
  });
}
