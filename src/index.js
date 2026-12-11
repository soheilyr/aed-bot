import path from 'node:path';
import dotenv from 'dotenv';
import { autoRetry } from '@grammyjs/auto-retry';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { loadConfig, ROOT } from './config/env.js';
import { createPrisma } from './database/client.js';
import { createBot } from './bot/createBot.js';
import { COMMANDS } from './bot/handlers/commands.js';
import { startHealthMonitor } from './services/health.js';
import { logger } from './utils/logger.js';

dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

// An unknown state is unsafe for financial software: log, exit, let PM2/Docker restart.
for (const event of ['uncaughtException', 'unhandledRejection']) {
  process.on(event, (error) => {
    logger.error(event, { error });
    process.exit(1);
  });
}

async function main() {
  const config = loadConfig();
  const prisma = createPrisma(config.databaseUrl);
  try {
    await prisma.calculation.count();
  } catch (error) {
    throw new Error(`Database is not ready. Run "npm run migrate" first. (${error.code ?? error.name})`);
  }

  const botConfig = config.proxyUrl
    ? { client: { baseFetchConfig: { agent: new HttpsProxyAgent(config.proxyUrl), compress: true } } }
    : undefined;
  const { bot, sessions } = createBot({ config, prisma, logger, botConfig });
  bot.api.config.use(autoRetry({ maxRetryAttempts: 3, maxDelaySeconds: 60 }));

  // grammY retries network failures silently, so say what we are waiting for.
  logger.info('connecting to Telegram');
  const stillWaiting = setInterval(
    () => logger.warn('Telegram is not reachable yet; check the network or PROXY_URL'),
    20_000,
  );
  await bot.init();
  clearInterval(stillWaiting);
  await bot.api.setMyCommands(COMMANDS).catch((error) => logger.warn('could not set commands', { error }));

  const stopHealth = startHealthMonitor({ api: bot.api, prisma, logger });
  await sessions.cleanup();
  const cleanup = setInterval(
    () => sessions.cleanup().catch((error) => logger.error('session cleanup failed', { error })),
    60_000,
  );

  let stopping = false;
  const shutdown = async (signal) => {
    if (stopping) return;
    stopping = true;
    logger.info('shutting down', { signal });
    stopHealth();
    clearInterval(cleanup);
    await bot.stop();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));

  await bot.start({
    allowed_updates: ['message', 'callback_query'],
    onStart: (me) => logger.info('bot started', { username: me.username }),
  });
}

main().catch((error) => {
  logger.error('fatal', { error });
  process.exit(1);
});
