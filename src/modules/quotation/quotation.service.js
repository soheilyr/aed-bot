import { Decimal } from '../../utils/decimal.js';
import { CalculationError, directRoute, usdtRouteForAed } from '../calculator/calculator.service.js';

/**
 * Customer quote. Cost is computed for the customer's exact quantity, so fixed
 * costs are spread over it. The unit selling price is rounded UP to a whole
 * Toman, which means the requested profit is never undercut by rounding.
 */
export function buildQuote({ input, route, profitType, profitValue, quantity }) {
  const qty = new Decimal(quantity);
  const options = {
    DIRECT: () => directRoute({ ...input, aedAmount: quantity }),
    USDT: () => usdtRouteForAed({ ...input, aedAmount: quantity }),
  };
  let usedRoute = route;
  let cost;
  if (route === 'CHEAPEST') {
    const direct = options.DIRECT();
    const usdt = options.USDT();
    usedRoute = usdt.totalToman.lt(direct.totalToman) ? 'USDT' : 'DIRECT';
    cost = usedRoute === 'USDT' ? usdt : direct;
  } else if (options[route]) {
    cost = options[route]();
  } else {
    throw new CalculationError('INVALID_ROUTE', 'مسیر تأمین نامعتبر است.');
  }

  const profit = new Decimal(profitValue);
  if (!profit.isFinite() || profit.isNegative() || !['FIXED', 'PERCENT'].includes(profitType)) {
    throw new CalculationError('INVALID_PROFIT', 'مقدار سود نامعتبر است.');
  }
  const rawPrice =
    profitType === 'FIXED' ? cost.costPerAed.plus(profit) : cost.costPerAed.times(profit.div(100).plus(1));
  // Drop division residue before rounding up, so 82000.000000000000001 stays 82000.
  const sellingPrice = rawPrice.toDecimalPlaces(12).toDecimalPlaces(0, Decimal.ROUND_CEIL);
  const totalPayment = sellingPrice.times(qty).toDecimalPlaces(0);
  return {
    route: usedRoute,
    quantity: qty,
    costPerAed: cost.costPerAed,
    totalCost: cost.totalToman,
    usdtRequired: cost.usdtAmount ?? null,
    sellingPrice,
    totalPayment,
    grossProfit: totalPayment.minus(cost.totalToman),
  };
}

