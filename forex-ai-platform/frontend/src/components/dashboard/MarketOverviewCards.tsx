import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { InstrumentBadge, ProviderBadge } from '@/components/common/badges';
import { useDailyReference, type LiveView } from '@/hooks/useMarketData';
import { useNow } from '@/hooks/useNow';
import type { PairOut, ProviderName } from '@/types/api';
import { cn } from '@/utils/cn';
import { formatPct, formatPips, formatPrice, timeAgo } from '@/utils/format';
import { displaySymbol } from '@/utils/pairs';

export function dailyChangePct(mid: number | undefined, prevClose: number | undefined): number | null {
  if (mid === undefined || prevClose === undefined || prevClose === 0) return null;
  return ((mid - prevClose) / prevClose) * 100;
}

function PairCard({ pair, view, provider, selected, onSelect }: { pair: PairOut; view: LiveView; provider: ProviderName | 'auto'; selected: boolean; onSelect: () => void }) {
  const daily = useDailyReference(pair.symbol, provider);
  const now = useNow(1000);
  const q = view.quote;
  const dec = pair.price_decimals;
  const change = dailyChangePct(q?.mid, daily.data?.prevClose);
  return (
    <Card className={cn('cursor-pointer transition-colors hover:border-accent/60', selected && 'border-accent')} >
      <button className="w-full text-left" onClick={onSelect} aria-pressed={selected} aria-label={`Select ${displaySymbol(pair.symbol)}`}>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2"><span className="text-sm font-semibold">{displaySymbol(pair.symbol)}</span><InstrumentBadge cls={pair.instrument_class} /></div>
            {q && <ProviderBadge provider={q.served_by} fallback={q.fallback_used} />}
          </div>
          {view.query.isLoading && <Skeleton className="h-16 w-full" />}
          {view.query.isError && <ErrorState error={view.query.error} compact onRetry={() => void view.query.refetch()} />}
          {q && (
            <>
              <div className="flex items-end justify-between">
                <span className={cn('num text-2xl font-semibold', q.is_stale && 'text-muted')} data-testid={`mid-${pair.symbol}`}>{formatPrice(q.mid, dec)}</span>
                <span className={cn('num text-sm', change === null ? 'text-muted' : change >= 0 ? 'text-bull' : 'text-bear')} title="Change versus the last closed 1D candle">{change === null ? '—' : formatPct(change)}</span>
              </div>
              <dl className="grid grid-cols-3 gap-2 text-xs">
                <div><dt className="text-muted">Bid</dt><dd className="num">{formatPrice(q.bid, dec)}</dd></div>
                <div><dt className="text-muted">Ask</dt><dd className="num">{formatPrice(q.ask, dec)}</dd></div>
                <div><dt className="text-muted">Spread</dt><dd className="num">{q.spread_pips != null ? formatPips(q.spread_pips) : '—'}</dd></div>
              </dl>
              <div className="flex flex-wrap items-center gap-1 text-[11px] text-muted">
                <span>{timeAgo(q.timestamp, now)}</span>
                {view.fromStream && <Badge tone="bull">stream</Badge>}
                {q.quote_type === 'mid_only' && <Badge title="This provider supplies a single price, no bid or ask">mid only</Badge>}
                {q.is_stale && <Badge tone="warn">stale</Badge>}
              </div>
            </>
          )}
        </CardContent>
      </button>
    </Card>
  );
}

export function MarketOverviewCards({ pairs, views, provider, selected, onSelect }: { pairs: PairOut[]; views: LiveView[]; provider: ProviderName | 'auto'; selected: string; onSelect: (symbol: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {pairs.map((p, i) => <PairCard key={p.symbol} pair={p} view={views[i]} provider={provider} selected={selected === p.symbol} onSelect={() => onSelect(p.symbol)} />)}
    </div>
  );
}
