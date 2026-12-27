import { defineConfig } from 'vitest/config';
import path from 'node:path';

const base = process.env.TEST_DATABASE_URL ?? 'postgresql://orbita:orbita@localhost:5433/orbita';
const url = new URL(base);
url.searchParams.set('schema', `vitest_${Date.now()}`);
process.env.VITEST_DATABASE_URL ??= url.toString();

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    env: { DATABASE_URL: process.env.VITEST_DATABASE_URL },
    globalSetup: ['./vitest.global-setup.ts'],
    fileParallelism: false,
  },
});
