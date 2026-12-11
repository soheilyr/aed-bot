import { z } from 'zod';
import * as messages from '../messages.js';
import * as keyboards from '../keyboards/index.js';
import { FEE_KEYS } from '../../modules/settings/settings.service.js';
import { currentStep, goBack, newSession, setValue } from '../conversations/machine.js';
import { inputFromRecord } from '../../modules/history/history.service.js';

const feeKey = FEE_KEYS.join('|');

/** Every accepted callback payload. Anything else is rejected. */
const callbackSchemas = {
  menu: z.string().regex(/^m:(home|compare|quote|history|settings|help)$/),
  step: z.string().regex(/^s:[0-9a-f]{8}:[A-Za-z]{1,24}:[A-Za-z]{1,16}$/),
  page: z.string().regex(/^h:\d{1,6}$/),
  record: z.string().regex(
    /^c:[A-Za-z0-9_-]{12}:(show|edit|fees|deffees|quote|ef-(directPrice|usdtPrice|aedRate|fees|usdtAmount))$/,
  ),
  setting: z.string().regex(
    new RegExp(`^set:(reset|cycle:(currency|digits|grouping|precision|mode)|fee:(${feeKey}))$`),
  ),
};

export function parseCallback(data) {
  for (const [type, schema] of Object.entries(callbackSchemas)) {
    if (schema.safeParse(data).success) return { type, parts: data.split(':').slice(1) };
  }
  return null;
}

const CHOICES = {
  feeChoice: ['custom', 'defaults', 'none'],
  route: ['CHEAPEST', 'DIRECT', 'USDT'],
  profitType: ['FIXED', 'PERCENT'],
  confirm: ['yes'],
};

export function registerCallbacks(bot, { controller, sessions, settings, history }) {
  async function menu(ctx, [target]) {
    const userId = String(ctx.from.id);
    if (target === 'compare') return controller.startCompare(ctx);
    if (target === 'quote') return controller.startQuote(ctx);
    await sessions.clear(userId);
    if (target === 'history') return controller.showHistory(ctx);
    if (target === 'settings') return controller.showSettings(ctx);
    if (target === 'help') return controller.send(ctx, messages.HELP, keyboards.homeButton());
    return controller.send(ctx, messages.WELCOME, keyboards.mainMenu());
  }

  async function step(ctx, [nonce, stepName, action]) {
    const userId = String(ctx.from.id);
    const { session, expired } = await sessions.load(userId);
    if (expired) return controller.send(ctx, messages.NOTICES.expired, keyboards.mainMenu());
    // The button must belong to this session AND to the question being asked now.
    if (!session || session.nonce !== nonce || currentStep(session) !== stepName) {
      return ctx.reply(messages.NOTICES.stale);
    }
    if (action === 'cancel') {
      await sessions.clear(userId);
      return controller.send(ctx, messages.NOTICES.cancelled, keyboards.mainMenu());
    }
    if (action === 'back') {
      goBack(session);
      return controller.advance(ctx, session);
    }
    const current = await settings.get(userId);
    if (CHOICES[stepName]?.includes(action)) {
      setValue(session, stepName, action, current);
    } else if (FEE_KEYS.includes(stepName) && (action === 'zero' || action === 'preset')) {
      setValue(session, stepName, action === 'zero' ? '0' : current[stepName]);
    } else {
      return ctx.reply(messages.NOTICES.invalidButton);
    }
    return controller.advance(ctx, session);
  }

  async function record(ctx, [id, action]) {
    const userId = String(ctx.from.id);
    const found = await history.findOwned(userId, id);
    if (!found) return ctx.reply(messages.NOTICES.notFound);
    if (action === 'quote') return controller.startQuote(ctx, found);
    if (action === 'edit') {
      return controller.send(ctx, 'کدام ورودی را تغییر می‌دهید؟', keyboards.editKeyboard(found));
    }
    if (action === 'show') {
      await sessions.clear(userId);
      return controller.showRecord(ctx, found);
    }

    const values = { ...inputFromRecord(found), askFees: false };
    if (action === 'fees' || action === 'ef-fees') {
      FEE_KEYS.forEach((key) => delete values[key]);
      delete values.usdtAmount;
      values.askFees = true;
      if (action === 'fees') values.feeChoice = 'custom';
    } else if (action === 'deffees') {
      const session = newSession('compare', { ...values, askFees: true, usdtAmount: undefined });
      setValue(session, 'feeChoice', 'defaults', await settings.get(userId));
      return controller.advance(ctx, session);
    } else {
      delete values[action.slice('ef-'.length)];
    }
    return controller.start(ctx, 'compare', values);
  }

  async function setting(ctx, [action, key]) {
    const userId = String(ctx.from.id);
    await sessions.clear(userId);
    if (action === 'fee') return controller.start(ctx, 'setfee', { key });
    if (action === 'cycle') await settings.cycle(userId, key);
    else await settings.reset(userId);
    return controller.showSettings(ctx, { edit: true });
  }

  const handlers = {
    menu,
    step,
    record,
    setting,
    page: (ctx, [page]) => controller.showHistory(ctx, Number(page), { edit: true }),
  };

  bot.on('callback_query:data', async (ctx) => {
    const parsed = parseCallback(ctx.callbackQuery.data);
    if (!parsed) return ctx.answerCallbackQuery({ text: messages.NOTICES.invalidButton });
    // Answer first so the button stops spinning; a very old query may refuse, which is harmless.
    await ctx.answerCallbackQuery().catch(() => {});
    await handlers[parsed.type](ctx, parsed.parts);
  });
}
