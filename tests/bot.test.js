/** End-to-end: real bot, real handlers, real SQLite. Only Telegram's HTTP API is faked. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { createBot } from '../src/bot/createBot.js';
import { createPrisma } from '../src/database/client.js';

const ADMIN = 111;
const OTHER_ADMIN = 222;
const quiet = { info() {}, warn() {}, error() {} };
const botInfo = {
  id: 1, is_bot: true, first_name: 'Test', username: 'test_bot', can_join_groups: false,
  can_read_all_group_messages: false, supports_inline_queries: false,
};

let dir;
let prisma;
let bot;
let calls = [];
let errors = [];
let clock = Date.now();
let updateId = 0;

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aed-'));
  const file = path.join(dir, 'test.db');
  const db = new Database(file);
  const migrations = new URL('../prisma/migrations/', import.meta.url);
  for (const entry of fs.readdirSync(migrations, { withFileTypes: true })) {
    if (entry.isDirectory()) db.exec(fs.readFileSync(new URL(`${entry.name}/migration.sql`, migrations), 'utf8'));
  }
  db.close();
  prisma = createPrisma(`file:${file}`);
  ({ bot } = createBot({
    config: { botToken: '1:test', adminIds: new Set([`${ADMIN}`, `${OTHER_ADMIN}`]), sessionTtlMs: 900_000, timezone: 'Asia/Tehran' },
    prisma,
    logger: { ...quiet, error: (message, meta) => errors.push([message, meta]) },
    botConfig: { botInfo },
    now: () => clock,
  }));
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload });
    return { ok: true, result: method === 'answerCallbackQuery' ? true : { message_id: 1, date: 0, chat: { id: ADMIN, type: 'private' } } };
  });
});

afterAll(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

beforeEach(async () => {
  await prisma.quotation.deleteMany();
  await prisma.calculation.deleteMany();
  await prisma.session.deleteMany();
  await prisma.userSettings.deleteMany();
  calls = [];
  errors = [];
});

const from = (id) => ({ id, is_bot: false, first_name: 'U' });

async function say(text, { id = ADMIN, type = 'private' } = {}) {
  calls = [];
  const entities = text.startsWith('/') ? [{ type: 'bot_command', offset: 0, length: text.split(' ')[0].length }] : undefined;
  await bot.handleUpdate({
    update_id: ++updateId,
    message: { message_id: updateId, date: 0, chat: { id: type === 'private' ? id : -5, type }, from: from(id), text, entities },
  });
}

async function press(data, { id = ADMIN } = {}) {
  calls = [];
  await bot.handleUpdate({
    update_id: ++updateId,
    callback_query: {
      id: `${updateId}`, chat_instance: 'x', data, from: from(id),
      message: { message_id: 1, date: 0, chat: { id, type: 'private' }, text: 'm' },
    },
  });
}

const output = () => calls.map((c) => c.payload.text ?? '').join('\n');
const buttons = () => calls.flatMap((c) => c.payload.reply_markup?.inline_keyboard?.flat() ?? []);
/** Presses the button whose callback data ends with the suffix, as a user would. */
async function tap(suffix) {
  const button = buttons().find((b) => b.callback_data.endsWith(suffix));
  expect(button, `button *${suffix} in: ${buttons().map((b) => b.callback_data)}`).toBeDefined();
  await press(button.callback_data);
}

describe('access control', () => {
  it('rejects strangers without touching the database', async () => {
    await say('82000 300000 3.6725', { id: 999 });
    expect(output()).toContain('اجازه');
    expect(await prisma.calculation.count()).toBe(0);
    await press('m:history', { id: 999 });
    expect(calls.map((c) => c.method)).toEqual(['answerCallbackQuery']);
  });
  it('ignores group chats even from an admin', async () => {
    await say('/start', { type: 'group' });
    expect(calls).toHaveLength(0);
  });
});

describe('conversations', () => {
  it('shows the welcome menu', async () => {
    await say('/start');
    expect(output()).toContain('به دستیار محاسبات ارزی خوش آمدید.');
    expect(buttons()).toHaveLength(5);
  });

  it('runs the quick flow step by step, with retry and back', async () => {
    await say('/compare');
    await say('hello');
    expect(output()).toContain('❌');
    await say('99000');
    await tap(':back');
    await say('۸۲۰۰۰');
    await say('300000');
    await say('3.6725');
    expect(output()).toContain('مسیر دوم (تبدیل تتر) ارزان‌تر است.');
    expect(output()).toContain('81,688 تومان');
    expect(output()).toContain('1,000 درهم: 311,777 تومان');
    const [record] = await prisma.calculation.findMany();
    expect(record).toMatchObject({ directPrice: '82000', cheapestRoute: 'USDT' });
    expect(await prisma.session.count()).toBe(0);
    expect(errors).toEqual([]);
  });

  it('accepts all three numbers in one message', async () => {
    await say('82000 300000 3.6725');
    expect(output()).toContain('گزارش مقایسه');
  });

  it('still asks about fees for a one-line message in advanced mode', async () => {
    await say('/settings');
    await tap('cycle:mode');
    await say('82000 300000 3.6725');
    expect(output()).toContain('کارمزدهای معامله');
    expect(await prisma.calculation.count()).toBe(0);
  });

  it('collects custom fees and asks for the trade size', async () => {
    await say('82000 300000 3.6725');
    await tap(':fees');
    await say('1'); // purchase fee
    await tap(':zero'); // conversion fee
    await say('5'); // network fee
    await say('200000'); // fixed costs
    await say('0.5'); // direct commission
    expect(output()).toContain('چند تتر');
    await say('3'); // smaller than the network fee
    expect(output()).toContain('کارمزد شبکه از مقدار تتر');
    await say('10000');
    expect(output()).toContain('حجم معامله: 10,000 USDT');
    expect(await prisma.calculation.count()).toBe(2);
    expect(errors).toEqual([]);
  });

  it('asks about fees in advanced mode and edits a previous result', async () => {
    await say('/settings');
    await tap('cycle:mode');
    await say('/compare');
    await say('82000');
    await say('300000');
    await say('3.6725');
    await tap(':none');
    await tap(':edit');
    await tap('ef-directPrice');
    await say('81000');
    expect(output()).toContain('مسیر اول (خرید مستقیم) ارزان‌تر است.');
    expect(errors).toEqual([]);
  });

  it('stores default fees and applies them on request', async () => {
    await say('/settings');
    await tap('fee:usdtFeePct');
    await say('2');
    await say('82000 300000 3.6725');
    expect(output()).toContain('بدون احتساب کارمزد');
    await tap(':deffees');
    expect(output()).toContain('کارمزد خرید تتر (٪): 2');
    expect(errors).toEqual([]);
  });

  it('builds a customer quote', async () => {
    await say('82000 300000 3.6725');
    await tap(':quote');
    await tap(':DIRECT');
    await tap(':FIXED');
    await say('500');
    await say('1000');
    expect(output()).toContain('82,500 تومان');
    expect(output()).toContain('500,000 تومان');
    expect(await prisma.quotation.count()).toBe(1);
    expect(errors).toEqual([]);
  });

  it('cancels, expires, and ignores stale buttons', async () => {
    await say('/compare');
    const stale = buttons().find((b) => b.callback_data.endsWith(':cancel')).callback_data;
    await say('/compare');
    await press(stale);
    expect(output()).toContain('دیگر معتبر نیست');
    await say('/cancel');
    expect(output()).toContain('لغو شد');
    await say('/compare');
    clock += 16 * 60_000;
    await say('82000');
    expect(output()).toContain('منقضی');
  });

  it("keeps each admin's history private", async () => {
    await say('82000 300000 3.6725');
    const { id } = await prisma.calculation.findFirst();
    await press(`c:${id}:show`, { id: OTHER_ADMIN });
    expect(output()).toContain('پیدا نشد');
  });

  it('paginates, exports and resets history', async () => {
    for (let i = 0; i < 7; i += 1) await say(`${82000 + i} 300000 3.6725`);
    await say('/history');
    expect(output()).toContain('صفحه 1 از 2');
    await tap('h:1');
    expect(calls.some((c) => c.method === 'editMessageText')).toBe(true);
    await say('/last');
    expect(output()).toContain('82,006');
    await say('/export');
    expect(calls.map((c) => c.method)).toEqual(['sendDocument']);
    await say('/reset');
    await tap(':yes');
    expect(await prisma.calculation.count()).toBe(0);
    expect(errors).toEqual([]);
  });

  it('applies display settings', async () => {
    await say('/settings');
    await tap('cycle:currency');
    await say('/settings');
    await tap('cycle:digits');
    await say('82000 300000 3.6725');
    expect(output()).toContain('۸۲۰,۰۰۰ ریال');
    expect(errors).toEqual([]);
  });
});
