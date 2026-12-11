import fs from 'node:fs';
import { HEARTBEAT_FILE } from '../src/services/health.js';

try {
  const age = Date.now() - fs.statSync(HEARTBEAT_FILE).mtimeMs;
  process.exit(age < 120_000 ? 0 : 1);
} catch {
  process.exit(1);
}
