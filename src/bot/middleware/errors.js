import { NOTICES } from '../messages.js';

/** Logs failures without message content and tells the user something went wrong. */
export function errorBoundary(logger) {
  return async (ctx, next) => {
    try {
      await next();
    } catch (error) {
      if (String(error?.description ?? '').includes('message is not modified')) return;
      logger.error('update failed', { updateId: ctx.update.update_id, error });
      try {
        if (ctx.chat?.type === 'private') await ctx.reply(NOTICES.failure);
      } catch (replyError) {
        logger.error('could not report failure to user', { error: replyError });
      }
    }
  };
}
