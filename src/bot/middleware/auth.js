import { NOTICES } from '../messages.js';

/** Allowlist + private-chat gate. Runs before anything touches the database. */
export function auth(adminIds, logger) {
  return async (ctx, next) => {
    // Groups and channels are ignored silently, even for admins.
    if (!ctx.from || ctx.chat?.type !== 'private') {
      if (ctx.callbackQuery) await ctx.answerCallbackQuery();
      return;
    }
    if (!adminIds.has(String(ctx.from.id))) {
      logger.warn('unauthorized access rejected', { userId: ctx.from.id });
      if (ctx.callbackQuery) await ctx.answerCallbackQuery({ text: NOTICES.unauthorized, show_alert: true });
      else if (ctx.message) await ctx.reply(`${NOTICES.unauthorized}\nشناسه شما: ${ctx.from.id}`);
      return;
    }
    await next();
  };
}
