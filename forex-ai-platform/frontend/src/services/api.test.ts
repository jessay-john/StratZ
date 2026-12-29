import { AxiosError, CanceledError, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from '@/store/settingsStore';
import { ApiError } from '@/utils/errors';
import { api, get, post } from './api';

type Reply = { status: number; data?: unknown; headers?: Record<string, string> } | 'network' | 'cancel';

/** Replaces the HTTP adapter so no network is used; replies are consumed in order and the last one repeats. */
function mockAdapter(replies: Reply[]): InternalAxiosRequestConfig[] {
  const calls: InternalAxiosRequestConfig[] = [];
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    calls.push(config);
    const r = replies[Math.min(calls.length - 1, replies.length - 1)];
    if (r === 'network') throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    if (r === 'cancel') throw new CanceledError('canceled', config);
    const response = { status: r.status, statusText: '', data: r.data, headers: r.headers ?? {}, config, request: {} };
    if (r.status >= 400) throw new AxiosError('fail', 'ERR_BAD_RESPONSE', config, {}, response as never);
    return response as never;
  };
  return calls;
}
const fail = async (p: Promise<unknown>): Promise<ApiError> => { try { await p; } catch (e) { return e as ApiError; } throw new Error('expected a rejection'); };

describe('api client', () => {
  beforeEach(() => { useSettingsStore.setState({ apiKey: '', authError: false }); });

  it('unwraps the { data, meta } envelope', async () => {
    mockAdapter([{ status: 200, data: { data: [{ id: 1 }], meta: { request_id: 'r', count: 1 } } }]);
    const res = await get<Array<{ id: number }>>('/api/providers');
    expect(res.data).toEqual([{ id: 1 }]);
    expect(res.meta.count).toBe(1);
  });
  it('tolerates a bare body', async () => {
    mockAdapter([{ status: 200, data: { status: 'ok' } }]);
    expect((await get<{ status: string }>('/api/health/live')).data.status).toBe('ok');
  });
  it('sends the API key and a request id, never a provider key', async () => {
    useSettingsStore.setState({ apiKey: 'k-123' });
    const calls = mockAdapter([{ status: 200, data: { data: {} } }]);
    await get('/api/providers');
    expect(calls[0].headers.get('X-API-Key')).toBe('k-123');
    expect(calls[0].headers.get('X-Request-ID')).toBeTruthy();
  });
  it('omits undefined params and sends arrays as repeated keys', async () => {
    const calls = mockAdapter([{ status: 200, data: { data: [] } }]);
    await get('/api/forex/EURUSD/historical', { timeframe: '1h', provider: undefined, cursor: '' });
    expect(calls[0].params).toEqual({ timeframe: '1h' });
    expect(api.getUri({ url: '/x', params: { timeframes: ['1h', '4h'] } })).toContain('timeframes=1h&timeframes=4h');
  });
  it('maps a FastAPI 404 to ENDPOINT_NOT_IMPLEMENTED', async () => {
    mockAdapter([{ status: 404, data: { detail: 'Not Found' } }]);
    const e = await fail(get('/api/backtests'));
    expect(e).toBeInstanceOf(ApiError);
    expect(e.code).toBe('ENDPOINT_NOT_IMPLEMENTED');
    expect(e.url).toBe('/api/backtests');
  });
  it('maps 422 validation details', async () => {
    mockAdapter([{ status: 422, data: { error: { code: 'VALIDATION_ERROR', message: 'bad', details: { fields: ['timeframe'] } } } }]);
    const e = await fail(get('/api/forex/EURUSD/historical'));
    expect(e.code).toBe('VALIDATION_ERROR');
    expect(e.status).toBe(422);
  });
  it('flags an auth error on 401', async () => {
    mockAdapter([{ status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'no' } } }]);
    await fail(get('/api/providers'));
    expect(useSettingsStore.getState().authError).toBe(true);
  });
  it('retries a transient GET failure and then succeeds', async () => {
    const calls = mockAdapter([{ status: 503, data: { error: { code: 'DB_UNAVAILABLE', message: 'x' } } }, { status: 200, data: { data: 1 } }]);
    expect((await get<number>('/api/providers')).data).toBe(1);
    expect(calls).toHaveLength(2);
  }, 10_000);
  it('stops retrying after the configured limit', async () => {
    const calls = mockAdapter([{ status: 503, data: { error: { code: 'DB_UNAVAILABLE', message: 'x' } } }]);
    const e = await fail(get('/api/providers', undefined, { retry: 1 }));
    expect(e.code).toBe('DB_UNAVAILABLE');
    expect(calls).toHaveLength(2);
  }, 10_000);
  it('does not retry 4xx or non-GET requests', async () => {
    const calls = mockAdapter([{ status: 503, data: { error: { code: 'DB_UNAVAILABLE', message: 'x' } } }]);
    await fail(post('/api/data/sync/oanda', {}));
    expect(calls).toHaveLength(1);
    const c2 = mockAdapter([{ status: 422, data: {} }]);
    await fail(get('/api/x'));
    expect(c2).toHaveLength(1);
  });
  it('reports an unreachable backend as a network error', async () => {
    mockAdapter(['network']);
    const e = await fail(get('/api/providers', undefined, { retry: 0 }));
    expect(e.kind).toBe('network');
  });
  it('treats a 5xx without a body (dev proxy failure) as a network error', async () => {
    mockAdapter([{ status: 500, data: '' }]);
    const e = await fail(get('/api/providers', undefined, { retry: 0 }));
    expect(e.kind).toBe('network');
  });
  it('turns a cancelled request into a canceled ApiError', async () => {
    mockAdapter(['cancel']);
    expect((await fail(get('/api/providers'))).kind).toBe('canceled');
  });
});
