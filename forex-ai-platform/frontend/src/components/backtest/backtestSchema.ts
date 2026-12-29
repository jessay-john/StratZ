import { z } from 'zod';
import { parseJsonObject } from '@/utils/backtest';

const tf = z.enum(['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w']);
const n = (label: string) => z.number({ invalid_type_error: `${label} is required` });

export const backtestSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  strategy_id: z.string().min(1, 'Choose a strategy'),
  strategy_params: z.string().refine((s) => parseJsonObject(s) !== null, 'Must be a JSON object'),
  pair: z.string().min(1, 'Choose a pair'),
  provider: z.enum(['dukascopy', 'twelve_data', 'alpha_vantage', 'oanda']),
  price_side: z.enum(['bid', 'ask', 'mid']),
  timeframes: z.array(tf).min(1, 'Select at least one timeframe'),
  execution_timeframe: tf,
  start: z.string().min(1, 'Start date is required'),
  end: z.string().min(1, 'End date is required'),
  initial_balance: n('Initial capital').positive(),
  risk_per_trade_pct: n('Risk %').positive().max(10, 'Max 10%'),
  spread_model: z.enum(['fixed', 'historical', 'session']),
  fixed_spread_pips: n('Spread').min(0),
  slippage_pips: n('Slippage').min(0),
  commission_per_100k_usd: n('Commission').min(0),
  mode: z.enum(['single', 'walk_forward']),
  holdout_fraction: n('Holdout').min(0).max(0.5),
  seed: n('Seed').int(),
  wf_scheme: z.enum(['anchored', 'rolling']),
  wf_train_days: n('Train days').int().positive(),
  wf_test_days: n('Test days').int().positive(),
  wf_step_days: n('Step days').int().positive(),
  wf_embargo_bars: n('Embargo').int().min(0),
  wf_objective: z.enum(['expectancy', 'profit_factor', 'sharpe']),
  wf_min_trades: n('Min trades').int().min(1),
  wf_param_grid: z.string(),
}).superRefine((v, ctx) => {
  if (v.start && v.end && v.end <= v.start) ctx.addIssue({ code: 'custom', path: ['end'], message: 'End must be after start' });
  if (!v.timeframes.includes(v.execution_timeframe)) ctx.addIssue({ code: 'custom', path: ['execution_timeframe'], message: 'Execution timeframe must be one of the selected timeframes' });
  if (v.mode === 'walk_forward') {
    const grid = parseJsonObject(v.wf_param_grid);
    if (!grid || Object.keys(grid).length === 0 || !Object.values(grid).every((x) => Array.isArray(x) && x.length > 0)) {
      ctx.addIssue({ code: 'custom', path: ['wf_param_grid'], message: 'Provide a JSON object of non-empty arrays, e.g. {"ema_fast":[10,20]}' });
    }
  }
});
