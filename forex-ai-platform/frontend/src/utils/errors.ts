/** Framework-free error model so it can be unit tested without axios. */
export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'canceled' | 'unknown';

export class ApiError extends Error {
  kind: ApiErrorKind;
  status: number | null;
  code: string;
  details?: Record<string, unknown>;
  requestId?: string;
  retryAfterS?: number;
  url?: string;
  method?: string;

  constructor(init: {
    message: string; kind: ApiErrorKind; status?: number | null; code?: string; details?: Record<string, unknown>;
    requestId?: string; retryAfterS?: number; url?: string; method?: string;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.kind = init.kind;
    this.status = init.status ?? null;
    this.code = init.code ?? 'UNKNOWN';
    this.details = init.details;
    this.requestId = init.requestId;
    this.retryAfterS = init.retryAfterS;
    this.url = init.url;
    this.method = init.method;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/** Which backend milestone provides a route (spec section 17). Used to explain 404s from the scaffold. */
export function milestoneForUrl(url?: string): string | undefined {
  if (!url) return undefined;
  if (/\/api\/ws\//.test(url)) return 'MS-6 (Live and WebSocket)';
  if (/\/api\/(forex|providers|data|system)/.test(url)) return 'MS-3 to MS-5 (connectors, ingestion, data API)';
  if (/\/api\/(analysis|signals|strategies)/.test(url)) return 'MS-9 (strategy, risk and agents)';
  if (/\/api\/backtests/.test(url)) return 'MS-10 (backtesting)';
  if (/\/api\/(paper|risk)/.test(url)) return 'MS-9 and MS-11 (risk, paper trading)';
  return undefined;
}

export interface ErrorView {
  title: string;
  message: string;
  hint?: string;
  tone: 'error' | 'warning' | 'info';
  action?: 'settings' | 'providers';
  retryable: boolean;
}

/** UI behaviour per error code: spec section 16.4. */
const CODE_VIEWS: Record<string, Omit<ErrorView, 'retryable'> & { retryable?: boolean }> = {
  UNAUTHORIZED: { title: 'API key missing or invalid', message: 'The backend rejected the request because no valid API key was sent.', hint: 'Open Settings and enter your API key.', tone: 'warning', action: 'settings' },
  FORBIDDEN: { title: 'Not allowed', message: 'Your API key does not have the scope required for this action.', tone: 'warning' },
  PAIR_NOT_FOUND: { title: 'Unknown currency pair', message: 'The backend does not know this pair. The list of pairs may be out of date.', hint: 'Reload the pair list.', tone: 'warning' },
  PROVIDER_NOT_FOUND: { title: 'Unknown provider', message: 'The backend does not know this provider.', tone: 'warning' },
  INSTRUMENT_UNAVAILABLE: { title: 'Instrument not offered by this provider', message: 'This provider does not offer this exact instrument. The terminal never substitutes one instrument for another (for example USD/CNY versus USD/CNH).', hint: 'Choose another provider.', tone: 'warning', action: 'providers' },
  PROVIDER_NOT_CONFIGURED: { title: 'Provider not configured', message: 'The backend has no credentials for this provider.', hint: 'Add the provider key to the backend .env and restart.', tone: 'warning', action: 'providers' },
  PROVIDER_UNAVAILABLE: { title: 'Provider unavailable', message: 'The upstream data provider failed to answer.', tone: 'error', retryable: true },
  PROVIDER_AUTH_FAILED: { title: 'Provider rejected the backend credentials', message: 'Check the provider key in the backend configuration.', tone: 'error' },
  UPSTREAM_RATE_LIMITED: { title: 'Provider quota reached', message: 'The upstream provider rate limit was hit.', tone: 'warning', retryable: true },
  RATE_LIMITED: { title: 'Too many requests', message: 'The API rate limit was reached.', tone: 'warning', retryable: true },
  LIVE_DATA_STALE: { title: 'Live quote is stale', message: 'The newest quote is older than the allowed age.', tone: 'warning', retryable: true },
  DATA_NOT_READY: { title: 'Not enough stored data', message: 'The backend does not hold enough candles for this request.', hint: 'Run a sync for the missing range on the Data Providers page.', tone: 'warning', action: 'providers' },
  DATA_QUALITY_BLOCKED: { title: 'Data quality issues block this request', message: 'Open error-level quality issues overlap the requested window.', hint: 'Review the quality issues on the Data Providers page.', tone: 'warning', action: 'providers' },
  SYNC_ALREADY_RUNNING: { title: 'A sync is already running', message: 'An active job exists for the same target.', tone: 'info' },
  RANGE_TOO_LARGE: { title: 'Range too large', message: 'Reduce the date range or use a higher timeframe.', tone: 'warning' },
  DATA_TYPE_NOT_SUPPORTED: { title: 'Data type not supported', message: 'This provider does not supply the requested data type.', tone: 'warning' },
  INVALID_TIMEFRAME: { title: 'Invalid timeframe', message: 'The timeframe is not supported by the backend.', tone: 'warning' },
  INVALID_DATE_RANGE: { title: 'Invalid date range', message: 'End must be after start and not in the future.', tone: 'warning' },
  SIGNAL_EXPIRED: { title: 'Signal expired', message: 'This signal is no longer valid.', tone: 'info' },
  SIGNAL_ALREADY_DECIDED: { title: 'Signal already decided', message: 'A decision was already recorded.', tone: 'info' },
  SIGNAL_RISK_REJECTED: { title: 'Rejected by risk', message: 'A risk-rejected signal cannot be approved.', tone: 'info' },
  HOLDOUT_ALREADY_USED: { title: 'Holdout already used', message: 'The holdout slice of this backtest was already evaluated.', tone: 'info' },
  DB_UNAVAILABLE: { title: 'Backend database unavailable', message: 'The backend cannot reach its database.', tone: 'error', retryable: true },
  QUEUE_UNAVAILABLE: { title: 'Backend queue unavailable', message: 'The backend cannot reach its job queue.', tone: 'error', retryable: true },
  INTERNAL_ERROR: { title: 'Backend error', message: 'The backend reported an internal error.', tone: 'error', retryable: true },
  ENDPOINT_NOT_IMPLEMENTED: { title: 'Endpoint not available on this backend yet', message: 'The backend answered 404 for this route. The backend scaffold implements routes milestone by milestone.', tone: 'info' },
};

export function describeError(err: unknown): ErrorView {
  if (!isApiError(err)) {
    return { title: 'Unexpected error', message: err instanceof Error ? err.message : String(err), tone: 'error', retryable: true };
  }
  if (err.kind === 'network') {
    return { title: 'Backend unavailable', message: 'The browser could not reach the API.', hint: 'Start the backend (cd backend && make up) and check VITE_API_BASE_URL.', tone: 'error', retryable: true };
  }
  if (err.kind === 'timeout') return { title: 'Request timed out', message: 'The backend did not answer in time.', tone: 'error', retryable: true };
  if (err.kind === 'canceled') return { title: 'Request cancelled', message: 'The request was cancelled.', tone: 'info', retryable: true };

  const known = CODE_VIEWS[err.code];
  if (known) {
    let hint = known.hint;
    let message = known.message;
    if (err.code === 'ENDPOINT_NOT_IMPLEMENTED') {
      const ms = milestoneForUrl(err.url);
      hint = ms ? `Expected from backend milestone ${ms}.` : 'Run npm run check:contract to compare with /openapi.json.';
    }
    if (err.retryAfterS) message += ` Retry in ${err.retryAfterS}s.`;
    if (err.code === 'RANGE_TOO_LARGE' && err.details?.max_range) message += ` Maximum: ${String(err.details.max_range)}.`;
    return { ...known, message, hint, retryable: known.retryable ?? false };
  }
  if (err.status === 422 || err.code === 'VALIDATION_ERROR') {
    const fields = Array.isArray(err.details?.fields) ? (err.details?.fields as unknown[]).map((f) => (typeof f === 'string' ? f : JSON.stringify(f))).join('; ') : '';
    return { title: 'Invalid request', message: fields || err.message, tone: 'warning', retryable: false };
  }
  if (err.status === 429) return { title: 'Too many requests', message: `Rate limited.${err.retryAfterS ? ` Retry in ${err.retryAfterS}s.` : ''}`, tone: 'warning', retryable: true };
  if (err.status !== null && err.status >= 500) {
    return { title: 'Backend error', message: err.message, hint: err.requestId ? `Request id: ${err.requestId}` : undefined, tone: 'error', retryable: true };
  }
  return { title: err.code === 'UNKNOWN' ? 'Request failed' : err.code, message: err.message, hint: err.requestId ? `Request id: ${err.requestId}` : undefined, tone: 'error', retryable: false };
}

/** Turns a decoded error response body (spec envelope, FastAPI default, or anything else) into code, message, details. */
export function parseErrorBody(status: number, body: unknown): { code: string; message: string; details?: Record<string, unknown>; requestId?: string; retryAfterS?: number } {
  const b = (body ?? {}) as Record<string, unknown>;
  const env = b.error as Record<string, unknown> | undefined;
  if (env && typeof env === 'object' && typeof env.code === 'string') {
    return {
      code: env.code,
      message: typeof env.message === 'string' ? env.message : env.code,
      details: env.details as Record<string, unknown> | undefined,
      requestId: typeof env.request_id === 'string' ? env.request_id : undefined,
      retryAfterS: typeof env.retry_after_s === 'number' ? env.retry_after_s : undefined,
    };
  }
  // FastAPI defaults: { detail: 'Not Found' } or { detail: [ { loc, msg, type } ] }
  if (status === 404) return { code: 'ENDPOINT_NOT_IMPLEMENTED', message: typeof b.detail === 'string' ? b.detail : 'Not Found' };
  if (status === 422 && Array.isArray(b.detail)) {
    const fields = (b.detail as Array<{ loc?: unknown[]; msg?: string }>).map((d) => `${(d.loc ?? []).join('.')}: ${d.msg ?? ''}`);
    return { code: 'VALIDATION_ERROR', message: 'Validation failed', details: { fields } };
  }
  if (status === 401) return { code: 'UNAUTHORIZED', message: 'Unauthorized' };
  if (status === 403) return { code: 'FORBIDDEN', message: 'Forbidden' };
  if (status === 429) return { code: 'RATE_LIMITED', message: 'Too many requests' };
  return { code: status >= 500 ? 'INTERNAL_ERROR' : 'HTTP_ERROR', message: typeof b.detail === 'string' ? b.detail : `HTTP ${status}` };
}
