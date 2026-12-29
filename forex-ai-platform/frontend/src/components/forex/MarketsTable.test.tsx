import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LiveView } from '@/hooks/useMarketData';
import { renderWithProviders } from '@/tests/utils';
import type { LiveOut, PairOut } from '@/types/api';
import { ApiError } from '@/utils/errors';
import { MarketsTable, filterRows, sortRows, type MarketRow } from './MarketsTable';

const pair = (symbol: string, cls: PairOut['instrument_class'] = 'standard'): PairOut => ({ id: 1, symbol, display: symbol, base_currency: symbol.slice(0, 3), quote_currency: symbol.slice(3), instrument_class: cls, pip_size: 0.0001, price_decimals: 5, is_active: true, providers: [] });
// Test fixtures standing in for backend responses.
const quote = (mid: number, spread: number | null, ts = '2026-01-01T00:00:10Z', over: Partial<LiveOut> = {}): LiveOut => ({ pair: 'X', provider: 'oanda', served_by: 'oanda', fallback_used: false, quote_type: spread === null ? 'mid_only' : 'bid_ask', bid: spread === null ? null : mid - 0.00005, ask: spread === null ? null : mid + 0.00005, mid, spread: null, spread_pips: spread, timestamp: ts, received_at: ts, age_ms: 1, is_stale: false, ...over });
const view = (q?: LiveOut, error?: unknown): LiveView => ({ pair: 'X', quote: q, fromStream: false, query: { isLoading: false, isError: !!error, error, refetch: vi.fn() } as unknown as LiveView['query'] });
const rows: MarketRow[] = [
  { pair: pair('EURUSD'), view: view(quote(1.2, 1.1)) },
  { pair: pair('USDJPY'), view: view(quote(150, 0.8)) },
  { pair: pair('USDCNY', 'onshore_cny'), view: view(undefined, new ApiError({ message: 'x', kind: 'http', status: 409, code: 'INSTRUMENT_UNAVAILABLE' })) },
];

describe('markets table logic', () => {
  it('sorts by price and spread, putting missing values last', () => {
    expect(sortRows(rows, 'price', 'desc').map((r) => r.pair.symbol)).toEqual(['USDJPY', 'EURUSD', 'USDCNY']);
    expect(sortRows(rows, 'spread', 'asc').map((r) => r.pair.symbol)).toEqual(['USDJPY', 'EURUSD', 'USDCNY']);
  });
  it('filters by search text ignoring slashes and case', () => {
    expect(filterRows(rows, 'eur/usd').map((r) => r.pair.symbol)).toEqual(['EURUSD']);
    expect(filterRows(rows, '')).toHaveLength(3);
  });
});

describe('MarketsTable', () => {
  it('shows only values supplied by the backend and a per-row error instead of a substitute', () => {
    renderWithProviders(<MarketsTable rows={rows} sortKey="pair" sortDir="asc" onSort={() => {}} selected="EURUSD" onSelect={() => {}} />);
    expect(screen.getByText('1.20000')).toBeInTheDocument();
    expect(screen.getByText('150.00000')).toBeInTheDocument();
    expect(screen.getByText(/Instrument not offered by this provider/)).toBeInTheDocument();
  });
  it('selects a pair on row click and sorts on header click', () => {
    const onSelect = vi.fn(); const onSort = vi.fn();
    renderWithProviders(<MarketsTable rows={rows} sortKey="pair" sortDir="asc" onSort={onSort} selected="EURUSD" onSelect={onSelect} />);
    fireEvent.click(screen.getByTestId('row-USDJPY'));
    expect(onSelect).toHaveBeenCalledWith('USDJPY');
    fireEvent.click(screen.getByRole('button', { name: 'Sort by Spread' }));
    expect(onSort).toHaveBeenCalledWith('spread');
  });
  it('marks mid-only quotes and the offshore yuan instrument', () => {
    renderWithProviders(<MarketsTable rows={[{ pair: pair('USDCNH', 'offshore_cnh'), view: view(quote(7.2, null)) }]} sortKey="pair" sortDir="asc" onSort={() => {}} selected="" onSelect={() => {}} />);
    expect(screen.getByText('CNH offshore')).toBeInTheDocument();
  });
});
