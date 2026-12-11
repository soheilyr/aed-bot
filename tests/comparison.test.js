import { describe, expect, it } from 'vitest';
import { compare, inputWarnings } from '../src/modules/comparison/comparison.service.js';
import { ZERO_FEES } from '../src/modules/settings/settings.service.js';

const input = { directPrice: '82000', usdtPrice: '300000', aedRate: '3.6725', ...ZERO_FEES };

describe('comparison', () => {
  it('finds the USDT route cheaper and computes savings from unrounded values', () => {
    const r = compare(input);
    expect(r.cheapest).toBe('USDT');
    expect(r.differencePerAed.toFixed(0)).toBe('312');
    expect(r.savings.map((s) => s.amount.toFixed(0))).toEqual(['311777', '1558884', '3117767']);
  });
  it('finds the direct route cheaper', () => {
    expect(compare({ ...input, directPrice: '81000' }).cheapest).toBe('DIRECT');
  });
  it('reports equality', () => {
    const r = compare({ ...input, directPrice: '80000', usdtPrice: '293800', aedRate: '3.6725' });
    expect(r.cheapest).toBe('EQUAL');
  });
  it('requires a trade size when fixed costs exist', () => {
    expect(() => compare({ ...input, fixedCosts: '1000' })).toThrow(/مقدار تتر/);
  });
  it('can recommend different routes for different sizes', () => {
    const r = compare({ ...input, fixedCosts: '1000000', usdtAmount: '100000' });
    expect(r.cheapest).toBe('USDT');
    expect(r.savings.map((s) => s.cheapest)).toEqual(['DIRECT', 'USDT', 'USDT']);
  });
  it('warns about an inverted rate', () => {
    expect(inputWarnings({ ...input, aedRate: '0.2723' })).toHaveLength(2);
    expect(inputWarnings(input)).toHaveLength(0);
  });
});
