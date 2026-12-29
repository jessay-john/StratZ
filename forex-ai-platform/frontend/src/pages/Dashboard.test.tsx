import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/services/api';
import { renderWithProviders } from '@/tests/utils';
import { useSettingsStore } from '@/store/settingsStore';
import { useLiveStore } from '@/store/liveStore';

const m = vi.hoisted(() => {
  const series = { setData: vi.fn(), update: vi.fn(), applyOptions: vi.fn(), createPriceLine: vi.fn(() => ({})), removePriceLine: vi.fn(), setMarkers: vi.fn() };
  const chart = { addCandlestickSeries: vi.fn(() => series), addHistogramSeries: vi.fn(), addLineSeries: vi.fn(), priceScale: vi.fn(), timeScale: vi.fn(() => ({ fitContent: vi.fn() })), applyOptions: vi.fn(), remove: vi.fn(), removeSeries: vi.fn() };
  return { series, chart };
});
vi.mock('lightweight-charts', () => ({ createChart: () => m.chart, ColorType: { Solid: 'solid' }, CrosshairMode: { Normal: 0 }, LineStyle: { Solid: 0, Dotted: 1, Dashed: 2 } }));

import Dashboard from './Dashboard';

// Test fixtures shaped like the backend contract. They simulate the API only inside this test.
const pairsBody = { data: [{ id: 1, symbol: 'EURUSD', display: 'EUR/USD', base_currency: 'EUR', quote_currency: 'USD', instrument_class: 'standard', pip_size: 0.0001, price_decimals: 5, is_active: true, providers: [] }], meta: {} };
const liveBody = { data: { pair: 'EURUSD', provider: 'oanda', served_by: 'oanda', fallback_used: false, quote_type: 'bid_ask', bid: 1.23454, ask: 1.23466, mid: 1.23460, spread: 0.00012, spread_pips: 1.2, timestamp: new Date().toISOString(), received_at: new Date().toISOString(), age_ms: 5, is_stale: false }, meta: {} };
const candle = { timestamp: '2026-01-01T00:00:00Z', open: 1.2, high: 1.3, low: 1.1, close: 1.25, volume: null, volume_type: 'none' };

function route(handler: (url: string, params: Record<string, unknown>) => { status: number; data: unknown }) {
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const r = handler(config.url ?? '', (config.params ?? {}) as Record<string, unknown>);
    const response = { status: r.status, statusText: '', data: r.data, headers: {}, config, request: {} };
    if (r.status >= 400) throw new AxiosError('fail', 'ERR_BAD_RESPONSE', config, {}, response as never);
    return response as never;
  };
}

describe('Dashboard integration with the API layer', () => {
  beforeEach(() => { useSettingsStore.setState({ apiKey: 'k', pair: 'EURUSD', timeframe: '1h', provider: 'auto', authError: false }); useLiveStore.setState({ wsStatus: 'unavailable', quotes: {}, candles: {} }); Object.values(m.series).forEach((f) => f.mockClear()); });

  it('shows prices and candles exactly as the backend returned them', async () => {
    route((url, params) => {
      if (url === '/api/forex/pairs') return { status: 200, data: pairsBody };
      if (url === '/api/forex/EURUSD/live') return { status: 200, data: liveBody };
      if (url === '/api/forex/EURUSD/historical') return { status: 200, data: { data: { pair: 'EURUSD', provider: 'oanda', timeframe: params.timeframe, price_side: 'mid', origin: 'native', candles: [candle] }, meta: {} } };
      return { status: 404, data: { detail: 'Not Found' } };
    });
    renderWithProviders(<Dashboard />);
    expect(await screen.findByTestId('mid-EURUSD')).toHaveTextContent('1.23460');
    await waitFor(() => expect(m.series.setData).toHaveBeenCalled());
    const calls = m.series.setData.mock.calls as unknown as Array<[Array<{ close: number }>]>;
    expect(calls.some((c) => c[0].length === 1 && c[0][0].close === 1.25)).toBe(true);
  });

  it('shows an empty state and draws no candles when the API returns none', async () => {
    route((url, params) => {
      if (url === '/api/forex/pairs') return { status: 200, data: pairsBody };
      if (url === '/api/forex/EURUSD/live') return { status: 200, data: liveBody };
      if (url === '/api/forex/EURUSD/historical') return { status: 200, data: { data: { pair: 'EURUSD', provider: 'oanda', timeframe: params.timeframe, price_side: 'mid', origin: 'native', candles: [] }, meta: { warnings: [{ code: 'NO_DATA_IN_RANGE', message: 'none' }] } } };
      return { status: 404, data: { detail: 'Not Found' } };
    });
    renderWithProviders(<Dashboard />);
    expect(await screen.findByText('No candles returned')).toBeInTheDocument();
    expect(screen.getByText(/NO_DATA_IN_RANGE/)).toBeInTheDocument();
    expect(m.series.setData).not.toHaveBeenCalled();
  });

  it('explains that the backend routes are not implemented yet instead of showing fake data', async () => {
    route(() => ({ status: 404, data: { detail: 'Not Found' } }));
    renderWithProviders(<Dashboard />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Endpoint not available on this backend yet');
    expect(screen.queryByTestId('mid-EURUSD')).toBeNull();
  });

  it('shows a per-pair error when one instrument is unavailable at the chosen provider', async () => {
    route((url) => {
      if (url === '/api/forex/pairs') return { status: 200, data: pairsBody };
      if (url === '/api/forex/EURUSD/live') return { status: 409, data: { error: { code: 'INSTRUMENT_UNAVAILABLE', message: 'no', request_id: 'r' } } };
      return { status: 409, data: { error: { code: 'INSTRUMENT_UNAVAILABLE', message: 'no' } } };
    });
    renderWithProviders(<Dashboard />);
    expect((await screen.findAllByText('Instrument not offered by this provider')).length).toBeGreaterThan(0);
  });
});
