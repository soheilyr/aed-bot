/**
 * Pure financial engine. No Telegram, no database, no rounding of intermediates.
 * All inputs are decimal strings / Decimals; all money is in Toman.
 */
import { Decimal } from '../../utils/decimal.js';

export class CalculationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CalculationError';
    this.code = code;
  }
}

function dec(value, name) {
  let result;
  try {
    result = new Decimal(value);
  } catch {
    throw new CalculationError('INVALID_NUMBER', `مقدار «${name}» نامعتبر است.`);
  }
  if (!result.isFinite() || result.isNegative()) {
    throw new CalculationError('INVALID_NUMBER', `مقدار «${name}» نامعتبر است.`);
  }
  return result;
}

function positive(value, name) {
  const result = dec(value, name);
  if (result.isZero()) throw new CalculationError('NOT_POSITIVE', `«${name}» باید بزرگ‌تر از صفر باشد.`);
  return result;
}

/** Returns the share that remains after a percentage fee: 1 - pct/100. */
function keepRatio(pct, name) {
  const value = dec(pct, name);
  if (value.gte(100)) throw new CalculationError('INVALID_FEE', `«${name}» باید کمتر از ۱۰۰٪ باشد.`);
  return new Decimal(1).minus(value.div(100));
}

/** Direct purchase of a given AED quantity. Commission is added on top of the price. */
export function directRoute({ directPrice, directCommissionPct = '0', aedAmount = '1' }) {
  const price = positive(directPrice, 'قیمت درهم');
  const quantity = positive(aedAmount, 'مقدار درهم');
  const commission = dec(directCommissionPct, 'کمیسیون خرید مستقیم').div(100);
  const totalToman = quantity.times(price).times(commission.plus(1));
  return { netAed: quantity, totalToman, costPerAed: totalToman.div(quantity) };
}

/** USDT route starting from the amount of USDT bought. */
export function usdtRoute({
  usdtAmount,
  usdtPrice,
  aedRate,
  usdtFeePct = '0',
  conversionFeePct = '0',
  networkFeeUsdt = '0',
  fixedCosts = '0',
}) {
  const amount = positive(usdtAmount, 'مقدار تتر');
  const price = positive(usdtPrice, 'قیمت تتر');
  const rate = positive(aedRate, 'نرخ تبدیل');
  const netUsdt = amount.minus(dec(networkFeeUsdt, 'کارمزد شبکه'));
  if (netUsdt.lte(0)) {
    throw new CalculationError('NETWORK_FEE_TOO_HIGH', 'کارمزد شبکه از مقدار تتر معامله بیشتر یا برابر آن است.');
  }
  const netAed = netUsdt.times(rate).times(keepRatio(conversionFeePct, 'کارمزد تبدیل'));
  const totalToman = amount
    .times(price)
    .times(dec(usdtFeePct, 'کارمزد خرید تتر').div(100).plus(1))
    .plus(dec(fixedCosts, 'هزینه ثابت'));
  return { usdtAmount: amount, netUsdt, netAed, totalToman, costPerAed: totalToman.div(netAed) };
}

/** USDT route sized so that exactly `aedAmount` AED is received. */
export function usdtRouteForAed({ aedAmount, ...input }) {
  const target = positive(aedAmount, 'مقدار درهم');
  const rate = positive(input.aedRate, 'نرخ تبدیل');
  const usdtAmount = target
    .div(rate.times(keepRatio(input.conversionFeePct ?? '0', 'کارمزد تبدیل')))
    .plus(dec(input.networkFeeUsdt ?? '0', 'کارمزد شبکه'));
  const result = usdtRoute({ ...input, usdtAmount });
  // Use the exact target to avoid a 1e-40 residue from the division above.
  return { ...result, netAed: target, costPerAed: result.totalToman.div(target) };
}

/** True when the unit cost depends on the size of the trade. */
export function hasSizeDependentCosts({ networkFeeUsdt = '0', fixedCosts = '0' }) {
  return !new Decimal(networkFeeUsdt).isZero() || !new Decimal(fixedCosts).isZero();
}
