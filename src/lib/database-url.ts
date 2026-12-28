const DIRECT_HOST = 'db.prisma.io';
const POOLED_HOST = 'pooled.db.prisma.io';

export function runtimeDatabaseUrl(value: string | undefined): string | undefined {
  if (!value || !URL.canParse(value)) return value;
  const url = new URL(value);
  if (url.hostname !== DIRECT_HOST) return value;
  url.hostname = POOLED_HOST;
  url.searchParams.set('pgbouncer', 'true');
  if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '5');
  return url.toString();
}
