import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export default function setup() {
  const testDb = path.join(os.tmpdir(), 'orbita-vitest.db');
  for (const file of [testDb, `${testDb}-journal`]) fs.rmSync(file, { force: true });
  execSync('npx prisma migrate deploy', {
    stdio: 'ignore',
    env: { ...process.env, DATABASE_URL: `file:${testDb}` },
  });
}
