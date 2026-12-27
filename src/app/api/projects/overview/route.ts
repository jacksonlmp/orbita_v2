import { handle, json } from '@/lib/http';
import { getOverview } from '@/server/projects';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await getOverview()));
