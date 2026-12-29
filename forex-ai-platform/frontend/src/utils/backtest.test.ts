import { describe, expect, it } from 'vitest';
import { pickMetric, toBacktestCreate, winRatePct, type BacktestFormValues } from './backtest';

const form: BacktestFormValues = {
  name: 'n', strategy_id: 'smc_confluence', strategy_params: '{"k": 3}', pair: 'EURUSD', provider: 'dukascopy', price_side: 'mid',
  timeframes: ['1h', '15m'], execution_timeframe: '15m', start: '2025-01-01', end: '2025-06-01', initial_balance: 10000, risk_per_trade_pct: 0.5,
  spread_model: 'fixed', fixed_spread_pips: 1, slippage_pips: 0.2, commission_per_100k_usd: 5, mode: 'single', holdout_fraction: 0.2, seed: 42,
  wf_scheme: 'rolling', wf_train_days: 180, wf_test_days: 30, wf_step_days: 30, wf_embargo_bars: 50, wf_objective: 'expectancy', wf_min_trades: 30, wf_param_grid: '{"a":[1,2]}',
};

describe('pickMetric', () => {
  it('finds the first matching key', () => { expect(pickMetric({ profit_factor: 1.4 }, ['profit_factor'])).toBe(1.4); });
  it('accepts numeric strings (Decimal serialisation)', () => { expect(pickMetric({ total_return_pct: '12.5' }, ['total_return_pct'])).toBe(12.5); });
  it('prefers top-level, then out-of-sample metrics', () => {
    expect(pickMetric({ oos: { win_rate: 0.55 } }, ['win_rate'])).toBe(0.55);
    expect(pickMetric({ win_rate: 0.4, oos: { win_rate: 0.55 } }, ['win_rate'])).toBe(0.4);
  });
  it('returns null instead of inventing a value', () => {
    expect(pickMetric({}, ['x'])).toBeNull();
    expect(pickMetric(null, ['x'])).toBeNull();
    expect(pickMetric({ x: 'abc' }, ['x'])).toBeNull();
  });
  it('shows fractions as percentages', () => {
    expect(winRatePct(0.55)).toBeCloseTo(55, 9);
    expect(winRatePct(55)).toBe(55);
    expect(winRatePct(null)).toBeNull();
  });
});

describe('toBacktestCreate', () => {
  it('builds the single-pass request body', () => {
    const b = toBacktestCreate(form);
    expect(b.start).toBe('2025-01-01T00:00:00Z');
    expect(b.strategy_params).toEqual({ k: 3 });
    expect(b.costs.fixed_spread_pips).toBe(1);
    expect(b.walk_forward).toBeUndefined();
    expect(b.risk).toEqual({ initial_balance: 10000, risk_per_trade_pct: 0.5 });
  });
  it('adds walk-forward settings only in that mode', () => {
    const b = toBacktestCreate({ ...form, mode: 'walk_forward' });
    expect(b.walk_forward?.param_grid).toEqual({ a: [1, 2] });
    expect(b.walk_forward?.min_trades_per_fold).toBe(30);
  });
  it('omits the fixed spread for other spread models', () => {
    expect(toBacktestCreate({ ...form, spread_model: 'session' }).costs.fixed_spread_pips).toBeUndefined();
  });
});
