import type { HistoricalOut, LiveOut, PairOut, PriceSide, ProviderName, SpreadBucket, Timeframe } from '@/types/api';
import { get } from './api';

const p = (pair: string) => encodeURIComponent(pair);

export interface HistoricalParams {
  timeframe: Timeframe; provider?: ProviderName; fallback?: boolean; start?: string; end?: string;
  price_side?: PriceSide; origin?: 'native' | 'aggregated'; order?: 'asc' | 'desc'; limit?: number; cursor?: string;
}
export interface LiveParams { provider?: ProviderName; fallback?: boolean; max_age_s?: number; require_fresh?: boolean }

export const forexService = {
  pairs: (params?: { is_active?: boolean; provider?: ProviderName }, signal?: AbortSignal) =>
    get<PairOut[]>('/api/forex/pairs', params, { signal }),
  historical: (pair: string, params: HistoricalParams, signal?: AbortSignal) =>
    get<HistoricalOut>(`/api/forex/${p(pair)}/historical`, { ...params }, { signal }),
  live: (pair: string, params: LiveParams = {}, signal?: AbortSignal) =>
    get<LiveOut>(`/api/forex/${p(pair)}/live`, { ...params }, { signal }),
  spread: (pair: string, params: { provider?: ProviderName; start?: string; end?: string; resolution?: 'raw' | '1m' | '5m' | '1h'; limit?: number }, signal?: AbortSignal) =>
    get<{ pair: string; provider: ProviderName; resolution: string; points: SpreadBucket[] }>(`/api/forex/${p(pair)}/spread`, { ...params }, { signal }),
};
