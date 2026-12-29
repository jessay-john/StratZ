/**
 * TypeScript mirror of the backend contract (Technical Specification v1.0, sections 4.3, 4.5 and 7.2).
 * The backend scaffold does not serve these routes yet; where a DTO is not fully specified the field is optional and
 * marked UNRESOLVED. Confirm every type against http://localhost:8000/openapi.json (`npm run check:contract`).
 */
export type Timeframe = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w';
export type ProviderName = 'dukascopy' | 'twelve_data' | 'alpha_vantage' | 'oanda';
export type PriceSide = 'bid' | 'ask' | 'mid';
/** Pydantic Decimal can serialise as a string; always read through `num()`. */
export type Num = number | string;
export type Trend = 'bullish' | 'bearish' | 'range';

export interface Warning { code: string; message: string }
export interface Meta {
  request_id?: string; count?: number; next_cursor?: string | null;
  page?: number; page_size?: number; total?: number; served_by?: string; warnings?: Warning[];
}
export interface Envelope<T> { data: T; meta: Meta }
export interface ApiErrorBody {
  error: { code: string; message: string; details?: Record<string, unknown>; request_id?: string; retry_after_s?: number };
}

// ---------- providers and pairs ----------
export interface ProviderOut {
  id: number;
  name: ProviderName;
  type: string;
  status: 'active' | 'degraded' | 'disabled';
  configured: boolean;
  capabilities: { historical: boolean; live: boolean; ticks: boolean; bid_ask: boolean; streaming: boolean; timeframes: Timeframe[] };
  circuit_state: 'closed' | 'open' | 'half_open';
  last_success_at?: string | null;
  last_error?: { code: string; at: string } | null;
  rate_limit: { per_minute: number; remaining_minute?: number | null; daily_budget?: number | null; remaining_daily?: number | null };
}
export interface PairProviderSupport {
  provider: ProviderName; provider_symbol: string; is_available: boolean;
  supports_historical: boolean; supports_live: boolean; supports_ticks: boolean; supports_bid_ask: boolean; verified_at?: string | null;
}
export interface PairOut {
  id: number; symbol: string; display: string; base_currency: string; quote_currency: string;
  instrument_class: 'standard' | 'onshore_cny' | 'offshore_cnh';
  pip_size: Num; price_decimals: number; is_active: boolean; providers: PairProviderSupport[];
}

// ---------- market data ----------
export interface Candle {
  timestamp: string; open: number; high: number; low: number; close: number;
  volume?: number | null; volume_type: 'tick_count' | 'real' | 'none';
}
export interface HistoricalOut {
  pair: string; provider: ProviderName; timeframe: Timeframe; price_side: PriceSide; origin: 'native' | 'aggregated'; candles: Candle[];
}
export interface LiveOut {
  pair: string; provider: ProviderName; requested_provider?: ProviderName | null; served_by: ProviderName; fallback_used: boolean;
  quote_type: 'bid_ask' | 'mid_only'; bid?: number | null; ask?: number | null; mid: number;
  spread?: number | null; spread_pips?: number | null; timestamp: string; received_at: string; age_ms: number; is_stale: boolean;
}
export interface Tick { timestamp: string; bid: number; ask: number; bid_volume?: number | null; ask_volume?: number | null }
export interface SpreadBucket { bucket_start: string; avg_spread_pips: number; min_spread_pips: number; max_spread_pips: number; samples: number }

// ---------- data management ----------
export interface SyncRequest {
  pairs?: string[]; data_types: Array<'historical' | 'ticks' | 'live'>; timeframes?: Timeframe[];
  start?: string; end?: string; mode: 'incremental' | 'backfill'; allow_decompress?: boolean;
}
export interface SyncAccepted {
  job_id: string;
  accepted: Array<{ sync_log_id: number; pair: string; data_type: string; timeframe?: Timeframe | null }>;
  skipped: Array<{ pair: string; reason_code: string }>;
}
export interface SyncLogOut {
  id: number; job_id: string; provider: ProviderName; currency_pair: string | null; data_type: string; timeframe?: Timeframe | null;
  mode: string; range_start?: string | null; range_end?: string | null;
  records_fetched: number; records_inserted: number; records_duplicate: number; records_rejected: number;
  sync_status: 'queued' | 'running' | 'success' | 'partial' | 'failed' | 'cancelled';
  error_code?: string | null; error_message?: string | null; triggered_by: string; started_at?: string | null; completed_at?: string | null;
}
export interface QualityIssueOut {
  id: number; provider: ProviderName; pair?: string | null; timeframe?: Timeframe | null; issue_type: string;
  severity: 'info' | 'warning' | 'error'; issue_description: string; details: Record<string, unknown>;
  window_start?: string | null; window_end?: string | null; timestamp: string; resolved_at?: string | null;
}
export interface QualitySummary {
  provider: ProviderName; pair: string; score: number; open_errors: number; open_warnings: number;
  by_type: Record<string, number>; last_checked_at: string;
}
export interface CoverageOut {
  pair: string; provider: ProviderName; data_type: string; timeframe?: Timeframe | null;
  first_ts?: string | null; last_ts?: string | null; row_count: number; open_gaps: number; refreshed_at: string;
}

// ---------- analysis (spec 7.2) ----------
export interface AnalysisRunCreate {
  pair: string; timeframes?: Timeframe[]; as_of?: string; provider?: ProviderName;
  mode: 'analysis' | 'paper';
  options?: { strategy_id?: string; strategy_params?: Record<string, number | string | boolean>; use_llm?: boolean; allow_partial?: boolean; account_id?: string };
}
export type RunStatus = 'queued' | 'running' | 'awaiting_approval' | 'succeeded' | 'degraded' | 'failed' | 'cancelled';
export type RunOutcome = 'signal' | 'no_trade' | 'risk_rejected' | 'aborted';
export interface AnalysisRunOut {
  id: string; pair: string; provider?: ProviderName | null; mode: string; as_of: string; status: RunStatus; outcome?: RunOutcome | null;
  progress?: Array<{ node: string; status: string; started_at?: string | null; ended_at?: string | null }>;
  warnings?: Warning[]; error?: { code: string; message: string } | null; created_at?: string;
}
export interface TimeframeBias {
  timeframe: Timeframe; trend: Trend; structure: 'HH_HL' | 'LH_LL' | 'mixed'; ema_slope_atr: number; atr: number; last_close: number; candle_open: string;
}
export interface MtfAnalysis {
  biases: Partial<Record<Timeframe, TimeframeBias>>; htf_bias: 'bullish' | 'bearish' | 'neutral'; alignment_score: number; notes?: string[];
}
export interface SwingPoint { kind: 'high' | 'low'; price: number; pivot_time: string; confirmed_at: string }
export interface StructureEvent { kind: 'BOS' | 'CHOCH'; direction: 'bullish' | 'bearish'; level: number; broken_swing_time: string; confirmed_at: string }
export interface OrderBlock {
  direction: 'bullish' | 'bearish'; zone_low: number; zone_high: number; origin_time: string; created_at: string;
  mitigated: boolean; mitigated_at?: string | null; strength: number;
}
export interface FairValueGap { direction: 'bullish' | 'bearish'; gap_low: number; gap_high: number; formed_at: string; filled_pct: number }
export interface LiquidityPool {
  kind: 'equal_highs' | 'equal_lows' | 'prev_day_high' | 'prev_day_low' | 'session_high' | 'session_low';
  level: number; touches: number; swept: boolean; swept_at?: string | null;
}
export interface PremiumDiscount { range_low: number; range_high: number; equilibrium: number; zone_of_last_close: 'premium' | 'discount' | 'equilibrium' }
export interface SmcAnalysis {
  timeframe: Timeframe; trend_state: Trend; swings: SwingPoint[]; structure_events: StructureEvent[];
  order_blocks: OrderBlock[]; fair_value_gaps: FairValueGap[]; liquidity_pools: LiquidityPool[]; premium_discount?: PremiumDiscount | null;
}
export interface TakeProfit { price: Num; fraction: Num }
export interface TradeIdea {
  direction: 'long' | 'short' | 'none'; strategy_id: string; strategy_version: string; entry_type?: 'market' | 'limit' | null;
  entry?: Num | null; stop_loss?: Num | null; take_profits: TakeProfit[]; confidence: number; valid_until?: string | null;
  no_trade_reason?: string | null; evidence_refs: string[];
}
export interface RiskCheck { name: string; passed: boolean; value?: string | null; limit?: string | null }
export interface RiskDecision {
  approved: boolean; position_units?: Num | null; risk_amount?: Num | null; risk_pct?: Num | null; risk_reward?: Num | null;
  checks: RiskCheck[]; rejection_reasons: string[];
}
export interface ReviewResult { verdict: 'consistent' | 'concerns' | 'unavailable'; concerns: string[]; narrative: string; llm_model?: string | null }
export interface AnalysisResult {
  run_id: string; pair: string; as_of: string; outcome: RunOutcome;
  idea?: TradeIdea | null; risk?: RiskDecision | null; review?: ReviewResult | null;
  mtf?: MtfAnalysis | null; smc?: Partial<Record<Timeframe, SmcAnalysis>> | null;
  approval?: { decision: string; decided_at: string; note?: string | null } | null;
  execution?: { order_id: string; status: string } | null;
  warnings: Warning[]; degraded: boolean; graph_version: string;
}
export interface AgentRunOut {
  id: string; node_name: string; attempt: number; status: string; latency_ms?: number | null;
  llm_model?: string | null; error?: unknown; started_at: string; ended_at?: string | null;
}

// ---------- signals ----------
/** UNRESOLVED: SignalOut is described only as "signal, evidence, risk assessment, narrative" in spec 4.5. */
export interface SignalOut {
  id: string; analysis_run_id?: string; pair?: string; pair_id?: number; strategy_id: string; strategy_version?: string;
  direction: 'long' | 'short'; entry_price: Num; stop_loss: Num; take_profits: TakeProfit[]; confidence: number;
  evidence?: unknown; narrative?: string | null; valid_until: string;
  status: 'proposed' | 'approved' | 'rejected' | 'expired' | 'executed_paper';
  decided_at?: string | null; decision_note?: string | null; created_at: string; risk?: RiskDecision | null;
}

// ---------- backtests ----------
export interface StrategyInfo { id: string; version: string; description: string; params_schema: Record<string, unknown>; default_params: Record<string, unknown> }
export interface BacktestCreate {
  name: string; strategy_id: string; strategy_params: Record<string, number | string | boolean>; pair: string; provider: ProviderName;
  price_side: PriceSide; timeframes: Timeframe[]; execution_timeframe: Timeframe; start: string; end: string;
  holdout_fraction: number; mode: 'single' | 'walk_forward';
  costs: { spread_model: 'fixed' | 'historical' | 'session'; fixed_spread_pips?: number; slippage_pips: number; commission_per_100k_usd: number };
  risk: { initial_balance: number; risk_per_trade_pct: number };
  walk_forward?: {
    scheme: 'anchored' | 'rolling'; train_days: number; test_days: number; step_days: number; embargo_bars: number;
    param_grid: Record<string, Array<number | string>>; objective: 'expectancy' | 'profit_factor' | 'sharpe'; min_trades_per_fold: number;
  };
  seed: number;
}
/** UNRESOLVED: BacktestOut field names (metrics is a free-form JSON object, spec 10.6 lists the metric concepts). */
export interface BacktestOut {
  id: string; name: string; strategy_id: string; pair?: string; provider?: ProviderName; mode: 'single' | 'walk_forward';
  status: 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled'; progress: number;
  metrics?: Record<string, unknown> | null; error_message?: string | null;
  created_at?: string; started_at?: string | null; completed_at?: string | null; [extra: string]: unknown;
}
export interface BacktestTrade {
  id: number; fold_id?: number | null; direction: 'long' | 'short'; entry_ts: string; entry_price: Num; exit_ts: string; exit_price: Num;
  stop_loss: Num; take_profit?: Num | null; units: Num; pnl: Num; r_multiple?: Num | null; fees: Num; slippage_pips: Num; exit_reason: string;
}
export interface EquityPoint { ts: string; equity: Num; drawdown_pct: Num }
export interface BacktestFold {
  fold_index: number; train_start: string; train_end: string; test_start: string; test_end: string; embargo_bars: number;
  selected_params?: Record<string, unknown> | null; params_tried: number; is_metrics?: Record<string, unknown> | null; oos_metrics?: Record<string, unknown> | null;
}

// ---------- paper trading and risk ----------
export interface PaperAccount { id: string; name: string; base_currency: string; initial_balance: Num; balance: Num; created_at?: string }
export interface PositionOut {
  id: string; account_id?: string; order_id?: string; pair_id?: number; pair?: string; side: 'buy' | 'sell'; units: Num;
  entry_price: Num; stop_loss: Num; take_profit?: Num | null; status: 'open' | 'closed'; opened_at: string;
  closed_at?: string | null; close_price?: Num | null; pnl?: Num | null; close_reason?: 'tp' | 'sl' | 'manual' | 'expired' | null;
}
export interface OrderOut { id: string; signal_id?: string; pair?: string; side: 'buy' | 'sell'; order_type: string; units: Num; status: string; created_at: string }
export interface RiskLimitsOut {
  account_id?: string; risk_per_trade_pct: Num; max_daily_loss_pct: Num; max_open_positions: number; max_usd_exposure_pct: Num;
  min_risk_reward: Num; max_spread_pips: Record<string, number>; allowed_sessions: string[]; updated_at?: string;
}
