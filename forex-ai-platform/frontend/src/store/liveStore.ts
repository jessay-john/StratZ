import { create } from 'zustand';
import type { CandleEventData, PriceTickData, WsStatus } from '@/types/ws';

export interface MarketState { state: 'open' | 'closed'; next_open?: string; next_close?: string }
export interface ProviderLiveStatus { circuit_state: string; stale_pairs: string[]; reason?: string }

interface LiveState {
  quotes: Record<string, PriceTickData>;          // key: PAIR:provider
  candles: Record<string, CandleEventData>;       // key: PAIR:provider:timeframe
  wsStatus: WsStatus;
  wsInfo?: string;
  lastMessageAt: number | null;
  market: MarketState | null;
  providerStatus: Record<string, ProviderLiveStatus>;
  setQuote: (q: PriceTickData) => void;
  setCandle: (c: CandleEventData) => void;
  setWsStatus: (s: WsStatus, info?: string) => void;
  setMarket: (m: MarketState) => void;
  setProviderStatus: (provider: string, s: ProviderLiveStatus) => void;
  touch: () => void;
}

export const quoteKey = (pair: string, provider: string) => `${pair}:${provider}`;
export const candleKey = (pair: string, provider: string, tf: string) => `${pair}:${provider}:${tf}`;

export const useLiveStore = create<LiveState>()((set) => ({
  quotes: {}, candles: {}, wsStatus: 'idle', wsInfo: undefined, lastMessageAt: null, market: null, providerStatus: {},
  setQuote: (q) => set((s) => ({ quotes: { ...s.quotes, [quoteKey(q.pair, q.provider)]: q }, lastMessageAt: Date.now() })),
  setCandle: (c) => set((s) => ({ candles: { ...s.candles, [candleKey(c.pair, c.provider, c.timeframe)]: c }, lastMessageAt: Date.now() })),
  setWsStatus: (wsStatus, wsInfo) => set({ wsStatus, wsInfo }),
  setMarket: (market) => set({ market }),
  setProviderStatus: (provider, st) => set((s) => ({ providerStatus: { ...s.providerStatus, [provider]: st } })),
  touch: () => set({ lastMessageAt: Date.now() }),
}));
