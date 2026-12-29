import { useMemo } from 'react';
import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { forexService } from '@/services/forexService';
import { providerService } from '@/services/providerService';
import { useLiveStore, candleKey, quoteKey } from '@/store/liveStore';
import { useSettingsStore } from '@/store/settingsStore';
import type { Candle, HistoricalOut, LiveOut, Meta, PairOut, ProviderName, Timeframe } from '@/types/api';
import { toChartCandles, type ChartCandle } from '@/utils/chartData';
import { useChannel, useChannels } from './useChannel';

export function usePairs() {
  return useQuery({
    queryKey: ['pairs'],
    queryFn: ({ signal }) => forexService.pairs({ is_active: true }, signal),
    staleTime: 5 * 60_000,
    select: (r) => r.data,
  });
}

export function useProviders() {
  return useQuery({
    queryKey: ['providers'],
    queryFn: ({ signal }) => providerService.list(signal),
    refetchInterval: 15_000,
    select: (r) => r.data,
  });
}

export interface LiveView {
  pair: string;
  query: UseQueryResult<LiveOut | undefined>;
  quote: LiveOut | undefined;
  /** true when the shown quote came from the WebSocket stream */
  fromStream: boolean;
}

/**
 * Live quotes: one REST snapshot per pair, upgraded by WebSocket ticks when the socket is open. When the socket is not
 * open the snapshot is re-polled every 5 s (fallback); when it is open a slow 30 s refresh keeps the stale flag honest.
 * A selected provider is requested with fallback=false so one provider is never silently replaced by another.
 */
export function useLiveQuotes(pairs: string[], provider: ProviderName | 'auto'): LiveView[] {
  const wsOpen = useLiveStore((s) => s.wsStatus === 'open');
  const quotes = useLiveStore((s) => s.quotes);
  const requested = provider === 'auto' ? undefined : provider;
  const results = useQueries({
    queries: pairs.map((pair) => ({
      queryKey: ['live', pair, requested ?? 'auto'],
      queryFn: async ({ signal }: { signal: AbortSignal }) => (await forexService.live(pair, { provider: requested, fallback: requested ? false : true }, signal)).data,
      refetchInterval: wsOpen ? 30_000 : 5_000,
      staleTime: 2_000,
      retry: false,
    })),
  });
  const channels = results.map((r, i) => (r.data ? `price:${pairs[i]}:${r.data.served_by}` : '')).filter(Boolean);
  useChannels(channels);
  return pairs.map((pair, i) => {
    const q = results[i] as unknown as UseQueryResult<LiveOut | undefined>;
    const rest = q.data;
    const tick = rest ? quotes[quoteKey(pair, rest.served_by)] : undefined;
    if (rest && tick && Date.parse(tick.timestamp) >= Date.parse(rest.timestamp)) {
      const bid = tick.bid ?? null;
      const ask = tick.ask ?? null;
      const merged: LiveOut = {
        ...rest, bid, ask, mid: tick.mid, spread: bid !== null && ask !== null ? ask - bid : null,
        spread_pips: tick.spread_pips ?? null, timestamp: tick.timestamp, received_at: new Date().toISOString(), age_ms: 0, is_stale: false,
      };
      return { pair, query: q, quote: merged, fromStream: true };
    }
    return { pair, query: q, quote: rest, fromStream: false };
  });
}

export function useLiveQuote(pair: string, provider: ProviderName | 'auto'): LiveView {
  const list = useMemo(() => [pair], [pair]);
  return useLiveQuotes(list, provider)[0];
}

export interface CandlesView {
  candles: Candle[];
  meta: Meta | undefined;
  provider: ProviderName | undefined;
}

export function useCandles(args: { pair: string; timeframe: Timeframe; provider: ProviderName | 'auto'; limit?: number; enabled?: boolean }) {
  const { pair, timeframe, provider, limit = 1000, enabled = true } = args;
  const wsOpen = useLiveStore((s) => s.wsStatus === 'open');
  return useQuery({
    queryKey: ['candles', pair, timeframe, provider, limit],
    enabled: enabled && !!pair,
    queryFn: async ({ signal }) => {
      const res = await forexService.historical(pair, { timeframe, provider: provider === 'auto' ? undefined : provider, fallback: false, order: 'desc', limit }, signal);
      return res;
    },
    staleTime: 30_000,
    refetchInterval: wsOpen ? false : 60_000,
    retry: false,
    select: (res): { data: HistoricalOut; meta: Meta; candles: Candle[] } => ({
      data: res.data, meta: res.meta,
      // requested newest-first; the chart and indicators need ascending order
      candles: [...res.data.candles].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp)),
    }),
  });
}

/** Live candle for the chart from the WebSocket candle channel (empty until the backend streams candles). */
export function useLiveCandle(pair: string, provider: ProviderName | undefined, timeframe: Timeframe): ChartCandle | null {
  useChannel(provider ? `candle:${pair}:${provider}:${timeframe}` : null);
  const c = useLiveStore((s) => (provider ? s.candles[candleKey(pair, provider, timeframe)] : undefined));
  return useMemo(() => {
    if (!c) return null;
    const t = toChartCandles([{ timestamp: c.timestamp, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume, volume_type: c.volume_type ?? 'none' }]);
    return t[0] ?? null;
  }, [c]);
}

/** Previous closed daily candle (last 1D close, high and low) used for the day-change figure. */
export function useDailyReference(pair: string, provider: ProviderName | 'auto') {
  return useQuery({
    queryKey: ['candles', pair, '1d', provider, 2],
    queryFn: async ({ signal }) => (await forexService.historical(pair, { timeframe: '1d', provider: provider === 'auto' ? undefined : provider, fallback: false, order: 'desc', limit: 2 }, signal)).data,
    staleTime: 5 * 60_000,
    retry: false,
    select: (d) => {
      const sorted = [...d.candles].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
      const last = sorted[0];
      return last ? { prevClose: last.close, prevHigh: last.high, prevLow: last.low, timestamp: last.timestamp } : null;
    },
  });
}

export function useActiveSettings() {
  const pair = useSettingsStore((s) => s.pair);
  const timeframe = useSettingsStore((s) => s.timeframe);
  const provider = useSettingsStore((s) => s.provider);
  return { pair, timeframe, provider };
}

export function pairMeta(pairs: PairOut[] | undefined, symbol: string): PairOut | undefined {
  return pairs?.find((p) => p.symbol === symbol);
}
