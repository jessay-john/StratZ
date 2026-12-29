import { describe, expect, it } from 'vitest';
import type { PairOut, ProviderOut, SyncLogOut } from '@/types/api';
import { compareContract } from './contract';
import { summarizeProvider } from './providers';

const log = (over: Partial<SyncLogOut>): SyncLogOut => ({ id: 1, job_id: 'j', provider: 'oanda', currency_pair: 'EURUSD', data_type: 'historical', mode: 'incremental', records_fetched: 100, records_inserted: 90, records_duplicate: 10, records_rejected: 0, sync_status: 'success', triggered_by: 'api', completed_at: '2026-01-01T00:00:00Z', ...over });
const pair = (symbol: string, available: boolean): PairOut => ({ id: 1, symbol, display: symbol, base_currency: symbol.slice(0, 3), quote_currency: symbol.slice(3), instrument_class: 'standard', pip_size: 0.0001, price_decimals: 5, is_active: true, providers: [{ provider: 'oanda', provider_symbol: symbol, is_available: available, supports_historical: true, supports_live: true, supports_ticks: false, supports_bid_ask: true }] });

describe('summarizeProvider', () => {
  it('reports provider data from the backend only', () => {
    const info = { name: 'oanda', configured: true, status: 'active', circuit_state: 'closed', last_error: { code: 'X', at: 't' } } as unknown as ProviderOut;
    const s = summarizeProvider('oanda', [info], [log({}), log({ id: 2, completed_at: '2026-01-02T00:00:00Z' }), log({ id: 3, sync_status: 'failed', error_code: 'E1', error_message: 'bad' })], [pair('EURUSD', true), pair('USDCNY', false)]);
    expect(s.reported).toBe(true);
    expect(s.lastSyncAt).toBe('2026-01-02T00:00:00Z');
    expect(s.recordsFetched).toBe(300);
    expect(s.failedJobs).toBe(1);
    expect(s.availablePairs).toEqual(['EURUSD']);
    expect(s.unavailablePairs).toEqual(['USDCNY']);
    expect(s.lastErrors).toHaveLength(2);
  });
  it('does not pretend a provider the backend did not list exists', () => {
    const s = summarizeProvider('dukascopy', [], [], []);
    expect(s.reported).toBe(false);
    expect(s.lastSyncAt).toBeNull();
  });
});

describe('compareContract', () => {
  const eps = [{ method: 'GET', path: '/api/forex/{pair}/live', feature: 'live', milestone: 'MS-5', required: true, used_by: '' }, { method: 'POST', path: '/api/backtests', feature: 'bt', milestone: 'MS-10', required: true, used_by: '' }];
  it('matches routes ignoring parameter names and flags missing ones', () => {
    const rows = compareContract(eps, { paths: { '/api/forex/{symbol}/live': { get: {} }, '/api/health/live': { get: {} } } });
    expect(rows[0].present).toBe(true);
    expect(rows[1].present).toBe(false);
  });
  it('treats an empty spec as everything missing', () => {
    expect(compareContract(eps, {}).every((r) => !r.present)).toBe(true);
  });
});
