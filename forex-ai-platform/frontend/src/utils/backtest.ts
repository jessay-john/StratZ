import type { BacktestCreate, PriceSide, ProviderName, Timeframe } from '@/types/api';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * BacktestOut.metrics is a free-form JSON object (UNRESOLVED in the backend contract), so headline metrics are looked up
 * by several likely key names, first in the top level and then in out-of-sample / aggregate sub-objects.
 */
export function pickMetric(metrics: Record<string, unknown> | null | undefined, keys: string[]): number | null {
  if (!metrics) return null;
  const scopes = [metrics, metrics.oos, metrics.out_of_sample, metrics.oos_metrics, metrics.overall, metrics.aggregate].filter(isObj);
  for (const scope of scopes) {
    for (const k of keys) {
      const v = scope[k];
      const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

export const METRIC_KEYS = {
  totalReturn: ['total_return_pct', 'total_return', 'return_pct', 'net_return_pct'],
  winRate: ['win_rate', 'win_rate_pct', 'winrate'],
  profitFactor: ['profit_factor'],
  maxDrawdown: ['max_drawdown_pct', 'max_drawdown', 'max_dd_pct'],
  trades: ['total_trades', 'trades', 'n_trades', 'trade_count', 'trades_oos'],
  avgWin: ['avg_win', 'average_win', 'avg_profit', 'avg_win_r'],
  avgLoss: ['avg_loss', 'average_loss', 'avg_loss_r'],
} as const;

/** A win rate of 0 to 1 is shown as a percentage; a larger value is assumed to be a percentage already. */
export function winRatePct(v: number | null): number | null {
  if (v === null) return null;
  return v <= 1 ? v * 100 : v;
}

export interface BacktestFormValues {
  name: string; strategy_id: string; strategy_params: string; pair: string; provider: ProviderName; price_side: PriceSide;
  timeframes: Timeframe[]; execution_timeframe: Timeframe; start: string; end: string;
  initial_balance: number; risk_per_trade_pct: number;
  spread_model: 'fixed' | 'historical' | 'session'; fixed_spread_pips: number; slippage_pips: number; commission_per_100k_usd: number;
  mode: 'single' | 'walk_forward'; holdout_fraction: number; seed: number;
  wf_scheme: 'anchored' | 'rolling'; wf_train_days: number; wf_test_days: number; wf_step_days: number; wf_embargo_bars: number;
  wf_objective: 'expectancy' | 'profit_factor' | 'sharpe'; wf_min_trades: number; wf_param_grid: string;
}

export function parseJsonObject(text: string): Record<string, unknown> | null {
  try { const v: unknown = JSON.parse(text.trim() === '' ? '{}' : text); return isObj(v) ? v : null; } catch { return null; }
}

/** Form values to the POST /api/backtests body (spec 4.5). Dates are interpreted as UTC midnight. */
export function toBacktestCreate(v: BacktestFormValues): BacktestCreate {
  const params = (parseJsonObject(v.strategy_params) ?? {}) as Record<string, number | string | boolean>;
  const body: BacktestCreate = {
    name: v.name, strategy_id: v.strategy_id, strategy_params: params, pair: v.pair, provider: v.provider, price_side: v.price_side,
    timeframes: v.timeframes, execution_timeframe: v.execution_timeframe,
    start: `${v.start}T00:00:00Z`, end: `${v.end}T00:00:00Z`, holdout_fraction: v.holdout_fraction, mode: v.mode,
    costs: {
      spread_model: v.spread_model, slippage_pips: v.slippage_pips, commission_per_100k_usd: v.commission_per_100k_usd,
      ...(v.spread_model === 'fixed' ? { fixed_spread_pips: v.fixed_spread_pips } : {}),
    },
    risk: { initial_balance: v.initial_balance, risk_per_trade_pct: v.risk_per_trade_pct },
    seed: v.seed,
  };
  if (v.mode === 'walk_forward') {
    body.walk_forward = {
      scheme: v.wf_scheme, train_days: v.wf_train_days, test_days: v.wf_test_days, step_days: v.wf_step_days, embargo_bars: v.wf_embargo_bars,
      param_grid: (parseJsonObject(v.wf_param_grid) ?? {}) as Record<string, Array<number | string>>, objective: v.wf_objective, min_trades_per_fold: v.wf_min_trades,
    };
  }
  return body;
}
