import { describe, expect, it } from 'vitest';
import { buildQuote } from '../src/modules/quotation/quotation.service.js';
import { ZERO_FEES } from '../src/modules/settings/settings.service.js';

const input = { directPrice: '82000', usdtPrice: '300000', aedRate: '3.6725', ...ZERO_FEES };
const make = (extra) => buildQuote({ input, route: 'DIRECT', profitType: 'FIXED', profitValue: '500', quantity: '1000', ...extra });

describe('customer quote', () => {
  it('adds a fixed profit', () => {
    const q = make();
    expect(q.sellingPrice.toString()).toBe('82500');
    expect(q.totalPayment.toString()).toBe('82500000');
    expect(q.grossProfit.toString()).toBe('500000');
  });
  it('adds a percentage markup', () => {
    const q = make({ profitType: 'PERCENT', profitValue: '1.5' });
    expect(q.sellingPrice.toString()).toBe('83230');
    expect(q.grossProfit.toString()).toBe('1230000');
  });
  it('picks the cheapest route and rounds the price up', () => {
    const q = make({ route: 'CHEAPEST' });
    expect(q.route).toBe('USDT');
    expect(q.sellingPrice.toString()).toBe('82189');
    expect(q.grossProfit.gte(500 * 1000)).toBe(true);
  });
  it('spreads fixed costs over the customer quantity', () => {
    const withFixed = { ...input, fixedCosts: '1000000' };
    const small = make({ input: withFixed, route: 'USDT', quantity: '100' });
    const large = make({ input: withFixed, route: 'USDT', quantity: '100000' });
    expect(small.costPerAed.minus(large.costPerAed).toFixed(0)).toBe('9990');
  });
  it('rejects negative profit', () => {
    expect(() => make({ profitValue: '-1' })).toThrow();
  });
});
