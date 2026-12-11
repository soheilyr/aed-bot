import { describe, expect, it } from 'vitest';
import { parseField } from '../src/modules/calculator/validation.js';
import { normalizeNumber } from '../src/utils/numbers.js';
import { calculationsToCsv } from '../src/modules/history/csv.js';
import { loadConfig } from '../src/config/env.js';
import { parseCallback } from '../src/bot/handlers/callbacks.js';

describe('number input', () => {
  it.each([
    ['۸۲۰۰۰', '82000'],
    ['82,000', '82000'],
    ['۸۲٬۰۰۰', '82000'],
    ['۳٫۶۷۲۵', '3.6725'],
    ['3/6725', '3.6725'],
  ])('accepts %s', (raw, expected) => expect(normalizeNumber(raw)).toBe(expected));

  it.each(['', 'abc', '-5', '1e9', '3,6725', '82 000', '1.2.3'])('rejects %j', (raw) => {
    expect(normalizeNumber(raw)).toBeNull();
  });
  it('rejects ambiguous dotted money but allows three decimals in a rate', () => {
    expect(parseField('directPrice', '82.000').ok).toBe(false);
    expect(parseField('aedRate', '3.672').ok).toBe(true);
  });
  it('rejects zero rate and absurd values', () => {
    expect(parseField('aedRate', '0').ok).toBe(false);
    expect(parseField('directPrice', '82').ok).toBe(false);
    expect(parseField('usdtFeePct', '100').ok).toBe(false);
  });
});

describe('safety', () => {
  it('rejects unknown callback payloads', () => {
    expect(parseCallback('set:cycle:__proto__')).toBeNull();
    expect(parseCallback('c:../../etc:show')).toBeNull();
    expect(parseCallback('m:compare')).not.toBeNull();
  });
  it('requires an allowlist and never echoes secrets in errors', () => {
    const secret = 'not-a-token-SECRET';
    expect(() => loadConfig({ BOT_TOKEN: secret, ADMIN_TELEGRAM_IDS: '' })).toThrow(/ADMIN_TELEGRAM_IDS/);
    try {
      loadConfig({ BOT_TOKEN: secret, ADMIN_TELEGRAM_IDS: '1' });
    } catch (error) {
      expect(error.message).not.toContain(secret);
    }
  });
  it('neutralises spreadsheet formulas in CSV', () => {
    expect(calculationsToCsv([{ id: '-abc', directPrice: '1' }])).toContain("'-abc");
  });
});
