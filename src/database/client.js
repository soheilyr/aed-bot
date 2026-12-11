import path from 'node:path';
import fs from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { ROOT } from '../config/env.js';

export function createPrisma(databaseUrl) {
  const file = path.resolve(ROOT, databaseUrl.replace(/^file:/, ''));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${file}` }) });
}
