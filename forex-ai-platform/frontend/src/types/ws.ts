import type { Candle, Timeframe, ProviderName } from './api';

export interface WsEnvelope<T = unknown> { v: number; type: string; channel?: string; seq?: number; ts: string; data: T; id?: string }
export interface PriceTickData {
  pair: string; provider: ProviderName; quote_type: 'bid_ask' | 'mid_only'; bid?: number; ask?: number; mid: number; spread_pips?: number; timestamp: string;
}
export interface CandleEventData extends Omit<Candle, 'volume_type'> {
  pair: string; provider: ProviderName; timeframe: Timeframe; is_closed: boolean; volume_type?: Candle['volume_type'];
}
export type WsStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed' | 'unavailable';
