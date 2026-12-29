import { describe, expect, it } from 'vitest';
import { estimatePositionSize, riskReward } from './trading';

const eur = { base_currency: 'EUR', quote_currency: 'USD', pip_size: 0.0001 };
const jpy = { base_currency: 'USD', quote_currency: 'JPY', pip_size: '0.01' };

describe('estimatePositionSize (USD account)', () => {
  it('sizes EUR/USD from risk amount and stop distance', () => {
    const r = estimatePositionSize({ balance: 10000, riskPct: 1, entry: 1.1, stop: 1.095, pair: eur });
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.value.units).toBe(20000); expect(r.value.stopPips).toBeCloseTo(50, 6); expect(r.value.riskAmount).toBeCloseTo(100, 9); }
  });
  it('converts the pip value of USD/JPY at the entry price', () => {
    const r = estimatePositionSize({ balance: 10000, riskPct: 1, entry: 150, stop: 149.5, pair: jpy });
    expect(r.ok && r.value.units).toBe(30000);
  });
  it('works for a short position (stop above entry)', () => {
    const r = estimatePositionSize({ balance: 10000, riskPct: 1, entry: 1.1, stop: 1.105, pair: eur });
    expect(r.ok && r.value.units).toBe(20000);
  });
  it('refuses cross pairs and invalid input instead of guessing', () => {
    expect(estimatePositionSize({ balance: 1000, riskPct: 1, entry: 1, stop: 0.9, pair: { base_currency: 'EUR', quote_currency: 'JPY', pip_size: 0.01 } }).ok).toBe(false);
    expect(estimatePositionSize({ balance: 0, riskPct: 1, entry: 1, stop: 0.9, pair: eur }).ok).toBe(false);
    expect(estimatePositionSize({ balance: 1000, riskPct: 1, entry: 1, stop: 1, pair: eur }).ok).toBe(false);
  });
  it('computes risk reward', () => {
    expect(riskReward(1.1, 1.095, 1.11)).toBeCloseTo(2, 6);
    expect(riskReward(1.1, 1.1, 1.11)).toBeNull();
  });
});
