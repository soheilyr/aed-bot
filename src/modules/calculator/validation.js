import { z } from 'zod';
import { Decimal } from '../../utils/decimal.js';
import { normalizeNumber } from '../../utils/numbers.js';

function numberField({ min, max, money = false, label }) {
  return z.string().transform((raw, ctx) => {
    const normalized = normalizeNumber(raw, { money });
    const fail = (message) => {
      ctx.addIssue({ code: 'custom', message });
      return z.NEVER;
    };
    if (normalized === null) return fail('لطفاً فقط یک عدد معتبر وارد کنید (مثال: 82000 یا 3.6725).');
    const value = new Decimal(normalized);
    if (value.lt(min)) return fail(`${label} نباید کمتر از ${min} باشد.`);
    if (value.gt(max)) return fail(`${label} بیش از حد مجاز است.`);
    if (value.decimalPlaces() > 8) return fail('حداکثر ۸ رقم اعشار مجاز است.');
    return value.toFixed();
  });
}

export const schemas = {
  directPrice: numberField({ min: 1000, max: 1e12, money: true, label: 'قیمت درهم (تومان)' }),
  usdtPrice: numberField({ min: 1000, max: 1e12, money: true, label: 'قیمت تتر (تومان)' }),
  aedRate: numberField({ min: 0.0001, max: 1000, label: 'نرخ تبدیل' }),
  usdtFeePct: numberField({ min: 0, max: 99, label: 'درصد کارمزد' }),
  conversionFeePct: numberField({ min: 0, max: 99, label: 'درصد کارمزد' }),
  directCommissionPct: numberField({ min: 0, max: 99, label: 'درصد کمیسیون' }),
  networkFeeUsdt: numberField({ min: 0, max: 1e6, label: 'کارمزد شبکه' }),
  fixedCosts: numberField({ min: 0, max: 1e12, money: true, label: 'هزینه ثابت' }),
  usdtAmount: numberField({ min: 0.01, max: 1e10, label: 'مقدار تتر' }),
  quantity: numberField({ min: 0.01, max: 1e10, label: 'مقدار درهم' }),
  profitFixed: numberField({ min: 0, max: 1e9, money: true, label: 'سود' }),
  profitPercent: numberField({ min: 0, max: 100, label: 'درصد سود' }),
};

export function parseField(name, raw) {
  const result = schemas[name].safeParse(raw);
  return result.success
    ? { ok: true, value: result.data }
    : { ok: false, error: result.error.issues[0].message };
}
