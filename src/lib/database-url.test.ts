import { describe, expect, it } from 'vitest';
import { runtimeDatabaseUrl } from './database-url';

describe('runtimeDatabaseUrl', () => {
  it('sends the app to the pooled host, keeping the credentials', () => {
    const url = new URL(
      runtimeDatabaseUrl('postgres://user:secret@db.prisma.io:5432/postgres?sslmode=require')!,
    );
    expect([url.host, url.username, url.password]).toEqual(['pooled.db.prisma.io:5432', 'user', 'secret']);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      sslmode: 'require',
      pgbouncer: 'true',
      connection_limit: '5',
    });
  });

  it('keeps a chosen connection limit', () => {
    const value = 'postgres://u:p@db.prisma.io:5432/postgres?connection_limit=1';
    expect(runtimeDatabaseUrl(value)).toContain('connection_limit=1');
  });

  it('leaves other databases untouched', () => {
    const value = 'postgresql://orbita:orbita@localhost:5433/orbita';
    expect(runtimeDatabaseUrl(value)).toBe(value);
    expect(runtimeDatabaseUrl(undefined)).toBeUndefined();
  });
});
