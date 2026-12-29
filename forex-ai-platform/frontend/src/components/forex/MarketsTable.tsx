import { ArrowUpDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { InstrumentBadge, ProviderBadge } from '@/components/common/badges';
import type { LiveView } from '@/hooks/useMarketData';
import type { PairOut } from '@/types/api';
import { describeError } from '@/utils/errors';
import { formatPips, formatPrice, formatUtc, num } from '@/utils/format';
import { displaySymbol } from '@/utils/pairs';
import { cn } from '@/utils/cn';

export type SortKey = 'pair' | 'price' | 'spread' | 'updated';
export interface MarketRow { pair: PairOut; view: LiveView }

export function sortRows(rows: MarketRow[], key: SortKey, dir: 'asc' | 'desc'): MarketRow[] {
  const val = (r: MarketRow): number | string => {
    const q = r.view.quote;
    if (key === 'pair') return r.pair.symbol;
    if (key === 'price') return q?.mid ?? Number.NEGATIVE_INFINITY;
    if (key === 'spread') return q?.spread_pips ?? Number.POSITIVE_INFINITY;
    return q ? Date.parse(q.timestamp) : 0;
  };
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = val(a); const y = val(b);
    return (x < y ? -1 : x > y ? 1 : 0) * sign;
  });
}

export function filterRows(rows: MarketRow[], search: string): MarketRow[] {
  const s = search.replace(/[^a-z]/gi, '').toLowerCase();
  if (!s) return rows;
  return rows.filter((r) => r.pair.symbol.toLowerCase().includes(s));
}

function SortHead({ label, k, active, dir, onSort, className }: { label: string; k: SortKey; active: SortKey; dir: 'asc' | 'desc'; onSort: (k: SortKey) => void; className?: string }) {
  return (
    <TH className={className}>
      <button className={cn('inline-flex items-center gap-1 hover:text-fg', active === k && 'text-fg')} onClick={() => onSort(k)} aria-label={`Sort by ${label}`}>
        {label}<ArrowUpDown className="h-3 w-3" />{active === k && <span className="sr-only">{dir}</span>}
      </button>
    </TH>
  );
}

export function MarketsTable({ rows, sortKey, sortDir, onSort, selected, onSelect }: { rows: MarketRow[]; sortKey: SortKey; sortDir: 'asc' | 'desc'; onSort: (k: SortKey) => void; selected: string; onSelect: (symbol: string) => void }) {
  return (
    <Table>
      <THead>
        <TR>
          <SortHead label="Currency Pair" k="pair" active={sortKey} dir={sortDir} onSort={onSort} />
          <SortHead label="Price" k="price" active={sortKey} dir={sortDir} onSort={onSort} className="text-right" />
          <TH className="text-right">Bid</TH>
          <TH className="text-right">Ask</TH>
          <SortHead label="Spread" k="spread" active={sortKey} dir={sortDir} onSort={onSort} className="text-right" />
          <SortHead label="Last Updated" k="updated" active={sortKey} dir={sortDir} onSort={onSort} />
          <TH>Provider</TH>
        </TR>
      </THead>
      <TBody>
        {rows.map(({ pair, view }) => {
          const q = view.quote;
          const dec = pair.price_decimals;
          return (
            <TR key={pair.symbol} className={cn('cursor-pointer', selected === pair.symbol && 'bg-accent/10')} onClick={() => onSelect(pair.symbol)} data-testid={`row-${pair.symbol}`}>
              <TD className="font-medium"><span className="mr-2">{displaySymbol(pair.symbol)}</span><InstrumentBadge cls={pair.instrument_class} /></TD>
              {view.query.isLoading && <TD colSpan={6}><Skeleton className="h-5 w-full" /></TD>}
              {view.query.isError && <TD colSpan={6} className="text-xs text-warn">{describeError(view.query.error).title}: {describeError(view.query.error).message}</TD>}
              {q && (
                <>
                  <TD className={cn('num text-right', q.is_stale && 'text-muted')}>{formatPrice(q.mid, dec)}</TD>
                  <TD className="num text-right">{formatPrice(q.bid, dec)}</TD>
                  <TD className="num text-right">{formatPrice(q.ask, dec)}</TD>
                  <TD className="num text-right">{num(q.spread_pips) !== null ? formatPips(q.spread_pips) : <span className="text-muted" title="mid-only provider">—</span>}</TD>
                  <TD className="text-xs" title={formatUtc(q.timestamp)}>{formatUtc(q.timestamp)} {q.is_stale && <Badge tone="warn">stale</Badge>} {view.fromStream && <Badge tone="bull">stream</Badge>}</TD>
                  <TD><ProviderBadge provider={q.served_by} fallback={q.fallback_used} /></TD>
                </>
              )}
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
