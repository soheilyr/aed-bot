import * as messages from '../messages.js';
import * as keyboards from '../keyboards/index.js';

export const COMMANDS = [
  { command: 'start', description: 'شروع / منوی اصلی' },
  { command: 'compare', description: 'محاسبه و مقایسه قیمت' },
  { command: 'quote', description: 'قیمت فروش به مشتری' },
  { command: 'history', description: 'تاریخچه محاسبات' },
  { command: 'last', description: 'آخرین محاسبه' },
  { command: 'export', description: 'خروجی CSV' },
  { command: 'reset', description: 'پاک‌کردن تاریخچه' },
  { command: 'settings', description: 'تنظیمات' },
  { command: 'help', description: 'راهنما' },
  { command: 'cancel', description: 'انصراف' },
];

export function registerCommands(bot, { controller, sessions }) {
  /** Any command other than a flow-starting one abandons the open session. */
  const leaving = (handler) => async (ctx) => {
    await sessions.clear(String(ctx.from.id));
    await handler(ctx);
  };

  bot.command('start', leaving((ctx) => controller.send(ctx, messages.WELCOME, keyboards.mainMenu())));
  bot.command('help', leaving((ctx) => controller.send(ctx, messages.HELP, keyboards.homeButton())));
  bot.command('compare', (ctx) => controller.startCompare(ctx));
  bot.command('quote', (ctx) => controller.startQuote(ctx));
  bot.command('history', leaving((ctx) => controller.showHistory(ctx)));
  bot.command('last', leaving((ctx) => controller.showLast(ctx)));
  bot.command('export', leaving((ctx) => controller.exportCsv(ctx)));
  bot.command('reset', (ctx) => controller.start(ctx, 'reset'));
  bot.command('settings', leaving((ctx) => controller.showSettings(ctx)));
  bot.command('cancel', async (ctx) => {
    const cleared = await sessions.clear(String(ctx.from.id));
    await controller.send(
      ctx,
      cleared ? messages.NOTICES.cancelled : messages.NOTICES.nothingToCancel,
      keyboards.mainMenu(),
    );
  });
}
