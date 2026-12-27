import { execSync } from 'node:child_process';

export default function setup() {
  const url = process.env.VITEST_DATABASE_URL as string;
  if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname)) {
    throw new Error('Os testes só rodam em um Postgres local. Confira TEST_DATABASE_URL.');
  }
  const env = { ...process.env, DATABASE_URL: url };
  execSync('npx prisma migrate deploy', { stdio: 'pipe', env });

  return () => {
    const schema = new URL(url).searchParams.get('schema');
    execSync('npx prisma db execute --schema prisma/schema.prisma --stdin', {
      input: `DROP SCHEMA IF EXISTS "${schema}" CASCADE;`,
      stdio: 'pipe',
      env,
    });
  };
}
