import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../config/env.js';

export const HEARTBEAT_FILE = path.join(ROOT, 'data', 'heartbeat');

/** Touches the heartbeat file only while both Telegram and the database answer. */
export function startHealthMonitor({ api, prisma, logger, intervalMs = 30_000 }) {
  let failures = 0;
  const check = async () => {
    try {
      await api.getMe();
      await prisma.$queryRaw`SELECT 1`;
      fs.mkdirSync(path.dirname(HEARTBEAT_FILE), { recursive: true });
      fs.writeFileSync(HEARTBEAT_FILE, new Date().toISOString());
      if (failures > 0) logger.info('health restored', { after: failures });
      failures = 0;
    } catch (error) {
      failures += 1;
      logger.error('health check failed', { failures, error });
    }
  };
  void check();
  const timer = setInterval(check, intervalMs);
  return () => clearInterval(timer);
}
