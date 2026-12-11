import { parseField } from '../calculator/validation.js';

export const FEE_KEYS = ['usdtFeePct', 'conversionFeePct', 'networkFeeUsdt', 'fixedCosts', 'directCommissionPct'];
export const ZERO_FEES = Object.freeze(Object.fromEntries(FEE_KEYS.map((key) => [key, '0'])));

const OPTIONS = {
  currency: ['TOMAN', 'RIAL'],
  digits: ['EN', 'FA'],
  grouping: [true, false],
  precision: [0, 1, 2, 4],
  mode: ['QUICK', 'ADVANCED'],
};

export function createSettingsService(prisma) {
  const get = (telegramId) =>
    prisma.userSettings.upsert({ where: { telegramId }, create: { telegramId }, update: {} });

  return {
    get,
    /** Moves an option to its next allowed value. */
    async cycle(telegramId, key) {
      if (!Object.hasOwn(OPTIONS, key)) throw new Error('Unknown setting');
      const current = await get(telegramId);
      const list = OPTIONS[key];
      const next = list[(list.indexOf(current[key]) + 1) % list.length];
      return prisma.userSettings.update({ where: { telegramId }, data: { [key]: next } });
    },
    async setFee(telegramId, key, raw) {
      if (!FEE_KEYS.includes(key)) throw new Error('Unknown fee');
      const parsed = parseField(key, String(raw));
      if (!parsed.ok) throw new Error(parsed.error);
      await get(telegramId);
      return prisma.userSettings.update({ where: { telegramId }, data: { [key]: parsed.value } });
    },
    async reset(telegramId) {
      await prisma.userSettings.deleteMany({ where: { telegramId } });
      return get(telegramId);
    },
  };
}

export const pickFees = (source) => Object.fromEntries(FEE_KEYS.map((key) => [key, source[key]]));
