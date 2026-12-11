/** Connects the state machine to Telegram: prompts, answers and completion. */
import { InputFile } from 'grammy';
import { parseField } from '../../modules/calculator/validation.js';
import { CalculationError } from '../../modules/calculator/calculator.service.js';
import { compare, inputWarnings } from '../../modules/comparison/comparison.service.js';
import { buildQuote } from '../../modules/quotation/quotation.service.js';
import { inputFromRecord } from '../../modules/history/history.service.js';
import { calculationsToCsv, quotationsToCsv } from '../../modules/history/csv.js';
import { createFormatter, escapeHtml } from '../../utils/format.js';
import * as messages from '../messages.js';
import * as keyboards from '../keyboards/index.js';
import { currentStep, newSession, setValue, toInput } from './machine.js';

export function createController({ config, settings: settingsService, history, sessions }) {
  const userId = (ctx) => String(ctx.from.id);
  const send = (ctx, text, keyboard) =>
    ctx.reply(text, { parse_mode: 'HTML', reply_markup: keyboard, link_preview_options: { is_disabled: true } });

  async function view(ctx) {
    const settings = await settingsService.get(userId(ctx));
    return { settings, format: createFormatter(settings, config.timezone) };
  }

  async function prompt(ctx, session, error) {
    const { settings, format } = await view(ctx);
    const step = currentStep(session);
    let key = step;
    if (step === 'profitValue') key = session.values.profitType === 'PERCENT' ? 'profitPercent' : 'profitFixed';
    if (step === 'value') key = session.values.key;
    const parts = [];
    if (error) parts.push(`❌ ${escapeHtml(error)}`);
    if (session.flow === 'compare') {
      const summary = messages.enteredSummary(session.values, format);
      if (summary) parts.push(summary);
    }
    parts.push(messages.PROMPTS[key]);
    await send(ctx, parts.join('\n\n'), keyboards.stepKeyboard(session, settings, format));
  }

  async function showRecord(ctx, record) {
    const { settings, format } = await view(ctx);
    const input = inputFromRecord(record);
    const text = messages.report(
      { input, result: compare(input), createdAt: record.createdAt, warnings: inputWarnings(input) },
      format,
    );
    await send(ctx, text, keyboards.resultKeyboard(record, settings));
  }

  async function finishCompare(ctx, session) {
    try {
      const { record } = await history.saveCalculation(userId(ctx), toInput(session.values));
      await sessions.clear(userId(ctx));
      await showRecord(ctx, record);
    } catch (error) {
      if (!(error instanceof CalculationError)) throw error;
      delete session.values.usdtAmount;
      await sessions.save(userId(ctx), session);
      await prompt(ctx, session, error.message);
    }
  }

  async function finishQuote(ctx, session) {
    const { calcId, route, profitType, profitValue, quantity } = session.values;
    const record = await history.findOwned(userId(ctx), calcId);
    await sessions.clear(userId(ctx));
    if (!record) return send(ctx, messages.NOTICES.notFound, keyboards.mainMenu());
    const { format } = await view(ctx);
    let quote;
    try {
      quote = buildQuote({ input: inputFromRecord(record), route, profitType, profitValue, quantity });
    } catch (error) {
      if (!(error instanceof CalculationError)) throw error;
      return send(ctx, `❌ ${escapeHtml(error.message)}`, keyboards.mainMenu());
    }
    await history.saveQuotation(userId(ctx), record.id, { profitType, profitValue }, quote);
    return send(
      ctx,
      messages.quoteReport({ quote, profitType, profitValue, basedOn: record.createdAt }, format),
      keyboards.homeButton(),
    );
  }

  /** Prompts for the next missing value, or completes the flow. */
  async function advance(ctx, session) {
    if (currentStep(session) !== null) {
      await sessions.save(userId(ctx), session);
      return prompt(ctx, session);
    }
    if (session.flow === 'compare') return finishCompare(ctx, session);
    if (session.flow === 'quote') return finishQuote(ctx, session);
    if (session.flow === 'setfee') {
      await settingsService.setFee(userId(ctx), session.values.key, session.values.value);
      await sessions.clear(userId(ctx));
      return showSettings(ctx);
    }
    if (session.flow === 'reset') {
      const count = await history.clear(userId(ctx));
      await sessions.clear(userId(ctx));
      const { format } = await view(ctx);
      return send(ctx, `🗑 تاریخچه پاک شد (${format.text(count)} محاسبه).`, keyboards.mainMenu());
    }
    throw new Error('Unhandled flow');
  }

  /** Starting a flow always replaces the previous one: one session per user. */
  const start = (ctx, flow, values) => advance(ctx, newSession(flow, values));

  async function startCompare(ctx, values = {}) {
    const { settings } = await view(ctx);
    return start(ctx, 'compare', { ...values, askFees: settings.mode === 'ADVANCED' });
  }

  async function answer(ctx, session, text) {
    const step = currentStep(session);
    if (['feeChoice', 'route', 'profitType', 'confirm'].includes(step)) {
      return prompt(ctx, session, 'لطفاً یکی از دکمه‌ها را انتخاب کنید.');
    }
    let field = step;
    if (step === 'value') field = session.values.key;
    if (step === 'profitValue') field = session.values.profitType === 'PERCENT' ? 'profitPercent' : 'profitFixed';
    const parsed = parseField(field, text);
    if (!parsed.ok) {
      await sessions.save(userId(ctx), session); // keeps the session alive while retrying
      return prompt(ctx, session, parsed.error);
    }
    setValue(session, step, parsed.value);
    return advance(ctx, session);
  }

  /** "82000 300000 3.6725" in one message fills the three main inputs at once. */
  function parseOneLine(text) {
    const parts = text.trim().split(/\s+/);
    if (parts.length !== 3) return null;
    const fields = ['directPrice', 'usdtPrice', 'aedRate'];
    const parsed = parts.map((part, i) => parseField(fields[i], part));
    if (!parsed.every((p) => p.ok)) return null;
    return Object.fromEntries(fields.map((field, i) => [field, parsed[i].value]));
  }

  async function showSettings(ctx, { edit = false } = {}) {
    const { settings, format } = await view(ctx);
    const text = messages.settingsText(settings, format);
    const options = { parse_mode: 'HTML', reply_markup: keyboards.settingsKeyboard(settings) };
    return edit ? ctx.editMessageText(text, options) : ctx.reply(text, options);
  }

  async function showHistory(ctx, page = 0, { edit = false } = {}) {
    const data = await history.page(userId(ctx), page);
    if (data.total === 0) return send(ctx, messages.NOTICES.noHistory, keyboards.mainMenu());
    const { format } = await view(ctx);
    const text = messages.historyList(data, format);
    const options = { parse_mode: 'HTML', reply_markup: keyboards.historyKeyboard(data) };
    return edit ? ctx.editMessageText(text, options) : ctx.reply(text, options);
  }

  async function showLast(ctx) {
    const record = await history.last(userId(ctx));
    return record ? showRecord(ctx, record) : send(ctx, messages.NOTICES.noHistory, keyboards.mainMenu());
  }

  async function exportCsv(ctx) {
    const rows = await history.all(userId(ctx));
    if (rows.length === 0) return send(ctx, messages.NOTICES.noHistory, keyboards.mainMenu());
    const stamp = new Date().toISOString().slice(0, 10);
    const file = (csv, name) => new InputFile(Buffer.from(csv, 'utf8'), `${name}-${stamp}.csv`);
    await ctx.replyWithDocument(file(calculationsToCsv(rows), 'aed-calculations'), {
      caption: 'خروجی محاسبات (مبالغ به تومان، زمان به UTC)',
    });
    const quotes = await history.allQuotations(userId(ctx));
    if (quotes.length) {
      await ctx.replyWithDocument(file(quotationsToCsv(quotes), 'aed-quotations'), { caption: 'خروجی قیمت‌های فروش' });
    }
  }

  async function startQuote(ctx, record) {
    const source = record ?? (await history.last(userId(ctx)));
    if (!source) return send(ctx, messages.NOTICES.needCalculation, keyboards.mainMenu());
    const { format } = await view(ctx);
    await send(
      ctx,
      `بر اساس محاسبه ${format.date(source.createdAt)}\nدرهم: ${format.total(source.directPrice)} | تتر: ${format.total(source.usdtPrice)}`,
    );
    return start(ctx, 'quote', { calcId: source.id });
  }

  return {
    send, prompt, advance, start, startCompare, startQuote, answer, parseOneLine,
    showRecord, showSettings, showHistory, showLast, exportCsv,
  };
}
