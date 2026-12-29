import { api, get, post, resolveBaseUrl } from './api';

export const systemService = {
  /** No key required; no retry so the status indicator reacts quickly. */
  live: async (signal?: AbortSignal) => {
    const res = await api.get('/api/health/live', { signal, retry: 0, timeout: 5000 });
    return res.data as { status: string };
  },
  ready: (signal?: AbortSignal) => get<Record<string, unknown>>('/api/health/ready', undefined, { signal, retry: 0 }),
  status: (signal?: AbortSignal) => get<Record<string, unknown>>('/api/system/status', undefined, { signal, retry: 0 }),
  wsTicket: async () => (await post<{ ticket: string; expires_in_s: number }>('/api/ws/ticket')).data,
  openapi: async (signal?: AbortSignal) => {
    const res = await api.get('/openapi.json', { signal, retry: 0, timeout: 8000 });
    return res.data as { paths?: Record<string, Record<string, unknown>> };
  },
  baseUrl: resolveBaseUrl,
};
