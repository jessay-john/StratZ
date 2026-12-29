import { describe, expect, it } from 'vitest';
import type { BacktestFormValues } from '@/utils/backtest';
import { syncSchema } from '../providers/SyncDialog';
import { backtestSchema } from './backtestSchema';

const ok: BacktestFormValues = {
  name: 'bt', strategy_id: 'smc_confluence', strategy_params: '{}', pair: 'EURUSD', provider: 'dukascopy', price_side: 'mid', timeframes: ['1h', '15m'], execution_timeframe: '15m',
  start: '2025-01-01', end: '2025-06-01', initial_balance: 10000, risk_per_trade_pct: 0.5, spread_model: 'fixed', fixed_spread_pips: 1, slippage_pips: 0.2, commission_per_100k_usd: 5,
  mode: 'single', holdout_fraction: 0.2, seed: 1, wf_scheme: 'rolling', wf_train_days: 180, wf_test_days: 30, wf_step_days: 30, wf_embargo_bars: 50, wf_objective: 'expectancy', wf_min_trades: 30, wf_param_grid: '{}',
};
const issues = (v: unknown) => { const r = backtestSchema.safeParse(v); return r.success ? [] : r.error.issues.map((i) => i.path.join('.')); };

describe('backtest form schema', () => {
  it('accepts a complete single-pass form', () => { expect(issues(ok)).toEqual([]); });
  it('requires a strategy', () => { expect(issues({ ...ok, strategy_id: '' })).toContain('strategy_id'); });
  it('rejects an end date that is not after the start date', () => { expect(issues({ ...ok, end: '2024-12-31' })).toContain('end'); });
  it('requires the execution timeframe to be among the selected timeframes', () => { expect(issues({ ...ok, execution_timeframe: '5m' })).toContain('execution_timeframe'); });
  it('rejects invalid strategy parameter JSON and excessive risk', () => {
    expect(issues({ ...ok, strategy_params: '{oops' })).toContain('strategy_params');
    expect(issues({ ...ok, risk_per_trade_pct: 50 })).toContain('risk_per_trade_pct');
  });
  it('needs a parameter grid only for walk-forward', () => {
    expect(issues({ ...ok, mode: 'walk_forward' })).toContain('wf_param_grid');
    expect(issues({ ...ok, mode: 'walk_forward', wf_param_grid: '{"a":[1,2]}' })).toEqual([]);
  });
});

describe('sync form schema', () => {
  const valid = { pairs: ['EURUSD'], data_types: ['historical'], timeframes: ['1h'], mode: 'incremental', allow_decompress: false };
  const bad = (v: unknown) => { const r = syncSchema.safeParse(v); return r.success ? [] : r.error.issues.map((i) => i.path.join('.')); };
  it('accepts an incremental historical sync', () => { expect(bad(valid)).toEqual([]); });
  it('needs timeframes for historical data and pairs', () => {
    expect(bad({ ...valid, timeframes: [] })).toContain('timeframes');
    expect(bad({ ...valid, pairs: [] })).toContain('pairs');
  });
  it('needs a valid date range for a backfill', () => {
    expect(bad({ ...valid, mode: 'backfill' })).toContain('start');
    expect(bad({ ...valid, mode: 'backfill', start: '2025-02-01', end: '2025-01-01' })).toContain('end');
    expect(bad({ ...valid, mode: 'backfill', start: '2025-01-01', end: '2025-02-01' })).toEqual([]);
  });
});
