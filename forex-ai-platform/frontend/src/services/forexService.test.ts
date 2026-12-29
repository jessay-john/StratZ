import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { api } from './api';
import { forexService } from './forexService';

function capture(data: unknown) {
  const calls: InternalAxiosRequestConfig[] = [];
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => { calls.push(config); return { status: 200, statusText: '', data, headers: {}, config, request: {} } as never; };
  void AxiosError;
  return calls;
}

describe('forexService request contract', () => {
  it('calls the documented live endpoint with provider and fallback parameters', async () => {
    const calls = capture({ data: { mid: 1 }, meta: {} });
    await forexService.live('EURUSD', { provider: 'oanda', fallback: false });
    expect(calls[0].url).toBe('/api/forex/EURUSD/live');
    expect(calls[0].params).toEqual({ provider: 'oanda', fallback: false });
  });
  it('calls the documented historical endpoint', async () => {
    const calls = capture({ data: { candles: [] }, meta: {} });
    await forexService.historical('USDJPY', { timeframe: '4h', order: 'desc', limit: 500 });
    expect(calls[0].url).toBe('/api/forex/USDJPY/historical');
    expect(calls[0].params).toEqual({ timeframe: '4h', order: 'desc', limit: 500 });
  });
  it('keeps USDCNY and USDCNH distinct in the URL', async () => {
    const calls = capture({ data: {}, meta: {} });
    await forexService.live('USDCNY');
    await forexService.live('USDCNH');
    expect(calls.map((c) => c.url)).toEqual(['/api/forex/USDCNY/live', '/api/forex/USDCNH/live']);
  });
  it('requests active pairs', async () => {
    const calls = capture({ data: [], meta: {} });
    await forexService.pairs({ is_active: true });
    expect(calls[0].url).toBe('/api/forex/pairs');
    expect(calls[0].params).toEqual({ is_active: true });
  });
});
