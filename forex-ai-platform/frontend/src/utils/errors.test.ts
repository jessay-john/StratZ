import { describe, expect, it } from 'vitest';
import { ApiError, describeError, milestoneForUrl, parseErrorBody } from './errors';

describe('parseErrorBody', () => {
  it('reads the backend error envelope', () => {
    const p = parseErrorBody(409, { error: { code: 'INSTRUMENT_UNAVAILABLE', message: 'no', request_id: 'r1', retry_after_s: 3 } });
    expect(p.code).toBe('INSTRUMENT_UNAVAILABLE');
    expect(p.requestId).toBe('r1');
    expect(p.retryAfterS).toBe(3);
  });
  it('maps the FastAPI default 404 to ENDPOINT_NOT_IMPLEMENTED', () => {
    expect(parseErrorBody(404, { detail: 'Not Found' }).code).toBe('ENDPOINT_NOT_IMPLEMENTED');
  });
  it('maps the FastAPI default 422 list', () => {
    const p = parseErrorBody(422, { detail: [{ loc: ['query', 'timeframe'], msg: 'field required', type: 'missing' }] });
    expect(p.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(p.details)).toContain('query.timeframe');
  });
  it('handles 401, 429 and 500 without a body', () => {
    expect(parseErrorBody(401, undefined).code).toBe('UNAUTHORIZED');
    expect(parseErrorBody(429, '').code).toBe('RATE_LIMITED');
    expect(parseErrorBody(500, {}).code).toBe('INTERNAL_ERROR');
  });
});

describe('describeError', () => {
  it('explains an unreachable backend', () => {
    const v = describeError(new ApiError({ message: 'x', kind: 'network' }));
    expect(v.title).toBe('Backend unavailable');
    expect(v.retryable).toBe(true);
  });
  it('points a missing key to Settings', () => {
    expect(describeError(new ApiError({ message: 'x', kind: 'http', status: 401, code: 'UNAUTHORIZED' })).action).toBe('settings');
  });
  it('explains USDCNY versus USDCNH instead of substituting', () => {
    const v = describeError(new ApiError({ message: 'x', kind: 'http', status: 409, code: 'INSTRUMENT_UNAVAILABLE' }));
    expect(v.message).toContain('USD/CNH');
  });
  it('names the backend milestone for a missing route', () => {
    const v = describeError(new ApiError({ message: 'x', kind: 'http', status: 404, code: 'ENDPOINT_NOT_IMPLEMENTED', url: '/api/backtests' }));
    expect(v.hint).toContain('MS-10');
    expect(milestoneForUrl('/api/forex/EURUSD/live')).toContain('MS-5');
  });
  it('includes the retry delay for rate limits', () => {
    expect(describeError(new ApiError({ message: 'x', kind: 'http', status: 429, code: 'RATE_LIMITED', retryAfterS: 7 })).message).toContain('7s');
  });
  it('degrades gracefully for unknown errors', () => {
    expect(describeError(new Error('boom')).message).toBe('boom');
  });
});
