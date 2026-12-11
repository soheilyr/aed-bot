import { describe, expect, it } from 'vitest';
import {
  CalculationError,
  directRoute,
  usdtRoute,
  usdtRouteForAed,
} from '../src/modules/calculator/calculator.service.js';

const base = { usdtAmount: '1000', usdtPrice: '300000', aedRate: '3.6725' };

describe('direct route', () => {
  it('equals the quoted price with no commission', () => {
    expect(directRoute({ directPrice: '82000' }).costPerAed.toString()).toBe('82000');
  });
  it('adds the supplier commission exactly once', () => {
    const r = directRoute({ directPrice: '82000', directCommissionPct: '1', aedAmount: '1000' });
    expect(r.totalToman.toString()).toBe('82820000');
    expect(r.costPerAed.toString()).toBe('82820');
  });
});

describe('USDT route', () => {
  it('converts with zero fees', () => {
    const r = usdtRoute(base);
    expect(r.netAed.toString()).toBe('3672.5');
    expect(r.totalToman.toString()).toBe('300000000');
    expect(r.costPerAed.toFixed(4)).toBe('81688.2233');
  });
  it('applies purchase and conversion fees once each', () => {
    const r = usdtRoute({ ...base, usdtFeePct: '1', conversionFeePct: '2' });
    expect(r.totalToman.toString()).toBe('303000000');
    expect(r.netAed.toString()).toBe('3599.05');
  });
  it('deducts the network fee from USDT before conversion', () => {
    const r = usdtRoute({ ...base, networkFeeUsdt: '10', conversionFeePct: '1' });
    expect(r.netUsdt.toString()).toBe('990');
    expect(r.netAed.toString()).toBe('3599.41725'); // 990 * 3.6725 * 0.99
    expect(r.totalToman.toString()).toBe('300000000');
  });
  it('adds fixed costs after the percentage fee', () => {
    const r = usdtRoute({ ...base, usdtFeePct: '1', fixedCosts: '500000' });
    expect(r.totalToman.toString()).toBe('303500000');
  });
  it('sizes the purchase to deliver an exact AED amount', () => {
    const input = { ...base, networkFeeUsdt: '5', conversionFeePct: '0.5', fixedCosts: '1000' };
    const sized = usdtRouteForAed({ ...input, aedAmount: '5000' });
    const forward = usdtRoute({ ...input, usdtAmount: sized.usdtAmount });
    expect(forward.netAed.toFixed(20)).toBe('5000.00000000000000000000');
  });
});

describe('invalid input', () => {
  it.each([
    ['zero rate', { aedRate: '0' }],
    ['negative rate', { aedRate: '-3.6' }],
    ['text rate', { aedRate: 'abc' }],
    ['infinite price', { usdtPrice: 'Infinity' }],
    ['zero USDT (division by zero)', { usdtAmount: '0' }],
    ['100% conversion fee (division by zero)', { conversionFeePct: '100' }],
    ['network fee swallowing the trade', { networkFeeUsdt: '1000' }],
  ])('rejects %s', (_, override) => {
    expect(() => usdtRoute({ ...base, ...override })).toThrow(CalculationError);
  });
  it('rejects a zero direct price and a zero target amount', () => {
    expect(() => directRoute({ directPrice: '0' })).toThrow(CalculationError);
    expect(() => usdtRouteForAed({ ...base, aedAmount: '0' })).toThrow(CalculationError);
  });
});

describe('precision', () => {
  it('has no binary floating point residue', () => {
    expect(directRoute({ directPrice: '0.1', aedAmount: '3' }).totalToman.toString()).toBe('0.3');
  });
  it('stays exact on very large trades', () => {
    const r = usdtRoute({ ...base, usdtAmount: '10000000000', usdtPrice: '999999999999' });
    expect(r.totalToman.toFixed()).toBe('9999999999990000000000');
  });
});
