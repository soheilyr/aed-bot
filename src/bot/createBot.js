import { Bot } from 'grammy';
import { createSettingsService } from '../modules/settings/settings.service.js';
import { createHistoryService } from '../modules/history/history.service.js';
import { createSessionStore } from '../services/session.store.js';
import { createController } from './conversations/controller.js';
import { auth } from './middleware/auth.js';
import { errorBoundary } from './middleware/errors.js';
import { registerCommands } from './handlers/commands.js';
import { registerCallbacks } from './handlers/callbacks.js';
import { registerText } from './handlers/text.js';

/** Wires everything together. Dependencies are injected so tests can drive the real bot. */
export function createBot({ config, prisma, logger, botConfig, now }) {
  const bot = new Bot(config.botToken, botConfig);
  const settings = createSettingsService(prisma);
  const history = createHistoryService(prisma);
  const sessions = createSessionStore(prisma, config.sessionTtlMs, now);
  const controller = createController({ config, settings, history, sessions });
  const deps = { controller, sessions, settings, history };

  bot.use(errorBoundary(logger));
  bot.use(auth(config.adminIds, logger));
  registerCommands(bot, deps);
  registerCallbacks(bot, deps);
  registerText(bot, deps);

  bot.catch((error) => logger.error('unhandled bot error', { error: error.error }));
  return { bot, sessions };
}
