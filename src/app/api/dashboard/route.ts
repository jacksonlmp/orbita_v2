import { handle, json, parseBody } from '@/lib/http';
import { dashboardLayoutSchema } from '@/lib/validators';
import { getDashboardLayout, saveDashboardLayout } from '@/server/dashboard';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await getDashboardLayout()));

export const PUT = handle(async (request: Request) => {
  const body = await parseBody(request, dashboardLayoutSchema);
  await saveDashboardLayout(body);
  return json(body);
});
