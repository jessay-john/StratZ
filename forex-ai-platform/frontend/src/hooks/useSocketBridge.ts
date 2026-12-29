import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { marketSocket } from '@/services/socketService';
import { useLiveStore } from '@/store/liveStore';
import { useNotificationStore } from '@/store/notificationStore';
import { useSettingsStore } from '@/store/settingsStore';
import type { CandleEventData, PriceTickData } from '@/types/ws';

const SYSTEM_CHANNELS = ['provider:status', 'market:status', 'system', 'signals'];

/** Mounted once in the app shell: runs the socket, routes messages into the stores and invalidates queries. */
export function useSocketBridge(): void {
  const apiKey = useSettingsStore((s) => s.apiKey);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!apiKey) { marketSocket.stop(); useLiveStore.getState().setWsStatus('idle'); return; }
    const live = useLiveStore.getState();
    const notify = useNotificationStore.getState().add;
    const offStatus = marketSocket.onStatus((s, info) => useLiveStore.getState().setWsStatus(s, info));
    const offMsg = marketSocket.onMessage((msg) => {
      const d = msg.data as Record<string, unknown>;
      switch (msg.type) {
        case 'price.tick': live.setQuote(msg.data as PriceTickData); break;
        case 'candle.update':
        case 'candle.close': live.setCandle(msg.data as CandleEventData); break;
        case 'market.status': live.setMarket(msg.data as { state: 'open' | 'closed'; next_open?: string; next_close?: string }); break;
        case 'provider.status': {
          const p = msg.data as { provider: string; circuit_state: string; stale_pairs: string[]; reason?: string };
          live.setProviderStatus(p.provider, { circuit_state: p.circuit_state, stale_pairs: p.stale_pairs ?? [], reason: p.reason });
          if (p.circuit_state === 'open') notify({ level: 'warning', title: `Provider ${p.provider} degraded`, body: p.reason ?? 'Circuit breaker open' });
          void queryClient.invalidateQueries({ queryKey: ['providers'] });
          break;
        }
        case 'analysis.progress': void queryClient.invalidateQueries({ queryKey: ['analysis', 'run', String(d.run_id)] }); break;
        case 'analysis.completed':
          notify({ level: 'success', title: 'Analysis completed', body: `Outcome: ${String(d.outcome)}` });
          void queryClient.invalidateQueries({ queryKey: ['analysis'] });
          void queryClient.invalidateQueries({ queryKey: ['signals'] });
          break;
        case 'analysis.failed':
          notify({ level: 'error', title: 'Analysis failed', body: `${String(d.error_code)}: ${String(d.message)}` });
          void queryClient.invalidateQueries({ queryKey: ['analysis'] });
          break;
        case 'signal.created':
          notify({ level: 'info', title: 'New signal', body: `${String(d.pair)} ${String(d.direction)}` });
          void queryClient.invalidateQueries({ queryKey: ['signals'] });
          break;
        case 'backtest.progress':
        case 'backtest.completed':
        case 'backtest.failed':
          void queryClient.invalidateQueries({ queryKey: ['backtest', String(d.backtest_id)] });
          break;
        case 'system.notice': notify({ level: 'info', title: 'System notice', body: String(d.message ?? '') }); break;
        case 'resync_required':
          void queryClient.invalidateQueries({ queryKey: ['live'] });
          void queryClient.invalidateQueries({ queryKey: ['candles'] });
          break;
        case 'error': console.warn('[ws] server error', msg.data); break;
        default: break;
      }
    });
    SYSTEM_CHANNELS.forEach((c) => marketSocket.retain(c));
    marketSocket.start();
    return () => {
      SYSTEM_CHANNELS.forEach((c) => marketSocket.release(c));
      marketSocket.stop(); // reports 'closed' to the store before the status listener is removed
      offStatus();
      offMsg();
    };
  }, [apiKey, queryClient]);
}
