import { defineConfig } from 'vitest/config';
import os from 'node:os';
import path from 'node:path';

const testDb = path.join(os.tmpdir(), 'orbita-vitest.db');

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    env: { DATABASE_URL: `file:${testDb}` },
    globalSetup: ['./vitest.global-setup.ts'],
    fileParallelism: false,
  },
});
