import { Decimal } from '../../utils/decimal.js';
import {
  CalculationError,
  directRoute,
  hasSizeDependentCosts,
  usdtRoute,
  usdtRouteForAed,
} from '../calculator/calculator.service.js';

export const SAVINGS_QUANTITIES = ['1000', '5000', '10000'];

function cheaper(directValue, usdtValue) {
  // Differences below a millionth of a Toman are division residue, not a real gap.
  const gap = directValue.minus(usdtValue).toDecimalPlaces(6);
  if (gap.isZero()) return 'EQUAL';
  return gap.gt(0) ? 'USDT' : 'DIRECT';
}

export function compare(input) {
  const sized = hasSizeDependentCosts(input);
  if (sized && !input.usdtAmount) {
    throw new CalculationError('AMOUNT_REQUIRED', 'برای کارمزد شبکه یا هزینه ثابت، مقدار تتر معامله لازم است.');
  }
  const direct = directRoute(input);
  // Without fixed costs the unit price is the same for any size, so 1 USDT is enough.
  const usdt = usdtRoute({ ...input, usdtAmount: sized ? input.usdtAmount : '1' });

  const savings = SAVINGS_QUANTITIES.map((quantity) => {
    const directTotal = directRoute({ ...input, aedAmount: quantity }).totalToman;
    let usdtTotal;
    try {
      usdtTotal = usdtRouteForAed({ ...input, aedAmount: quantity }).totalToman;
    } catch (error) {
      if (error instanceof CalculationError) return null;
      throw error;
    }
    return {
      quantity,
      amount: directTotal.minus(usdtTotal).abs(),
      cheapest: cheaper(directTotal, usdtTotal),
    };
  }).filter(Boolean);

  return {
    direct,
    usdt,
    sizeDependent: sized,
    cheapest: cheaper(direct.costPerAed, usdt.costPerAed),
    differencePerAed: direct.costPerAed.minus(usdt.costPerAed).abs(),
    savings,
  };
}

/** Non-blocking sanity checks that catch the usual typing mistakes. */
export function inputWarnings({ aedRate, directPrice, usdtPrice }) {
  const warnings = [];
  const rate = new Decimal(aedRate);
  if (rate.lt(3) || rate.gt('4.5')) {
    warnings.push('نرخ تبدیل غیرعادی است. این عدد باید «درهم دریافتی به ازای ۱ تتر» باشد (حدود 3.67).');
  }
  const ratio = new Decimal(usdtPrice).div(rate).div(directPrice);
  if (ratio.lt('0.8') || ratio.gt('1.2')) {
    warnings.push('اختلاف دو مسیر بیش از ۲۰٪ است. لطفاً قیمت‌های واردشده را بررسی کنید.');
  }
  return warnings;
}
