import * as messages from '../messages.js';
import * as keyboards from '../keyboards/index.js';
import { currentStep } from '../conversations/machine.js';

export function registerText(bot, { controller, sessions }) {
  bot.on('message:text', async (ctx) => {
    const userId = String(ctx.from.id);
    const text = ctx.message.text;
    if (text.startsWith('/')) return controller.send(ctx, messages.NOTICES.fallback, keyboards.mainMenu());

    const { session, expired } = await sessions.load(userId);
    const atStart = !session || (session.flow === 'compare' && currentStep(session) === 'directPrice');
    if (atStart) {
      const quick = controller.parseOneLine(text);
      if (quick) return controller.startCompare(ctx, quick);
    }
    if (session) return controller.answer(ctx, session, text);
    return controller.send(ctx, expired ? messages.NOTICES.expired : messages.NOTICES.fallback, keyboards.mainMenu());
  });

  bot.on('message', (ctx) => controller.send(ctx, messages.NOTICES.textOnly));
}
