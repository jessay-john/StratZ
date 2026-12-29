import axios, { type AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { useSettingsStore } from '@/store/settingsStore';
import type { Envelope } from '@/types/api';
import { ApiError, parseErrorBody } from '@/utils/errors';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Maximum automatic retries for transient GET failures (default 2). Use 0 to disable. */
    retry?: number;
    __retryCount?: number;
  }
}

/**
 * Dev: requests go to the Vite server, which proxies /api and /ws to the FastAPI backend (no CORS needed).
 * Otherwise the browser calls VITE_API_BASE_URL directly and the backend must allow this origin.
 */
export function resolveBaseUrl(): string {
  const useProxy = import.meta.env.DEV && import.meta.env.VITE_USE_DEV_PROXY !== 'false';
  if (useProxy) return '';
  return (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(/\/$/, '');
}

export const api = axios.create({
  baseURL: resolveBaseUrl(),
  timeout: 20_000,
  headers: { Accept: 'application/json' },
  // FastAPI expects repeated keys (timeframes=1h&timeframes=4h), not brackets.
  paramsSerializer: { indexes: null },
});

const RETRY_STATUS = new Set([408, 429, 502, 503, 504]);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function retryDelayMs(err: AxiosError, attempt: number): number {
  const header = Number(String((err.response?.headers as Record<string, unknown> | undefined)?.['retry-after'] ?? ''));
  if (Number.isFinite(header) && header > 0) return Math.min(header * 1000, 10_000);
  return 400 * 2 ** (attempt - 1) + Math.random() * 200;
}

function shouldRetry(err: AxiosError, cfg: AxiosRequestConfig): boolean {
  const method = (cfg.method ?? 'get').toLowerCase();
  if (method !== 'get' && method !== 'head') return false;
  if (cfg.signal?.aborted) return false;
  if ((cfg.__retryCount ?? 0) >= (cfg.retry ?? 2)) return false;
  if (!err.response) return true; // network error or timeout
  return RETRY_STATUS.has(err.response.status);
}

export function toApiError(err: AxiosError): ApiError {
  const url = err.config?.url;
  const method = err.config?.method?.toUpperCase();
  if (err.response) {
    const { status, data, headers } = err.response;
    const h = headers as Record<string, unknown>;
    const hasBody = typeof data === 'object' && data !== null && ('error' in data || 'detail' in data);
    // A 5xx without any JSON body is the dev proxy or a gateway failing to reach the backend.
    if (status >= 500 && !hasBody) {
      return new ApiError({ message: 'Backend not reachable', kind: 'network', status, url, method });
    }
    const p = parseErrorBody(status, data);
    const ra = Number(String(h['retry-after'] ?? ''));
    return new ApiError({
      message: p.message, kind: 'http', status, code: p.code, details: p.details,
      requestId: p.requestId ?? (typeof h['x-request-id'] === 'string' ? (h['x-request-id'] as string) : undefined),
      retryAfterS: p.retryAfterS ?? (Number.isFinite(ra) && ra > 0 ? ra : undefined), url, method,
    });
  }
  if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') return new ApiError({ message: 'Request timed out', kind: 'timeout', url, method });
  return new ApiError({ message: err.message || 'Network error', kind: 'network', url, method });
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const key = useSettingsStore.getState().apiKey;
  if (key) config.headers.set('X-API-Key', key);
  if (!config.headers.has('X-Request-ID') && typeof crypto !== 'undefined' && 'randomUUID' in crypto) config.headers.set('X-Request-ID', crypto.randomUUID());
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error: unknown) => {
    if (axios.isCancel(error)) throw new ApiError({ message: 'Request cancelled', kind: 'canceled' });
    if (!axios.isAxiosError(error)) throw new ApiError({ message: String(error), kind: 'unknown' });
    const cfg = error.config as InternalAxiosRequestConfig | undefined;
    if (cfg && shouldRetry(error, cfg)) {
      cfg.__retryCount = (cfg.__retryCount ?? 0) + 1;
      await sleep(retryDelayMs(error, cfg.__retryCount));
      if (cfg.signal?.aborted) throw new ApiError({ message: 'Request cancelled', kind: 'canceled' });
      return api.request(cfg);
    }
    const apiError = toApiError(error);
    if (apiError.status === 401) useSettingsStore.getState().setAuthError(true);
    throw apiError;
  },
);

export interface RequestOptions { signal?: AbortSignal; retry?: number; timeout?: number }

/** Accepts the spec envelope { data, meta } and tolerates a bare body. */
export function toEnvelope<T>(body: unknown): Envelope<T> {
  if (body && typeof body === 'object' && 'data' in (body as Record<string, unknown>)) {
    const b = body as { data: T; meta?: Envelope<T>['meta'] };
    return { data: b.data, meta: b.meta ?? {} };
  }
  return { data: body as T, meta: {} };
}

const clean = (params?: Record<string, unknown>) => {
  if (!params) return undefined;
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
};

export async function get<T>(url: string, params?: Record<string, unknown>, opts: RequestOptions = {}): Promise<Envelope<T>> {
  const res = await api.get(url, { params: clean(params), signal: opts.signal, retry: opts.retry, timeout: opts.timeout });
  return toEnvelope<T>(res.data);
}
export async function post<T>(url: string, body?: unknown, opts: RequestOptions = {}): Promise<Envelope<T>> {
  const res = await api.post(url, body, { signal: opts.signal, timeout: opts.timeout });
  return toEnvelope<T>(res.data);
}
export async function put<T>(url: string, body?: unknown, opts: RequestOptions = {}): Promise<Envelope<T>> {
  const res = await api.put(url, body, { signal: opts.signal, timeout: opts.timeout });
  return toEnvelope<T>(res.data);
}
export async function del(url: string): Promise<void> {
  await api.delete(url);
}
