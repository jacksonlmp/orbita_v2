import { handle, json } from '@/lib/http';
import { getCarOverview } from '@/server/car';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await getCarOverview()));
