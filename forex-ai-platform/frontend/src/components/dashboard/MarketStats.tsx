import { StatCard } from '@/components/common/StatCard';
import { useCandles, useDailyReference } from '@/hooks/useMarketData';
import type { LiveOut, PairOut, ProviderName, Timeframe } from '@/types/api';
import { formatPips, formatPrice, formatUtc } from '@/utils/format';
import { providerLabel } from '@/utils/pairs';
import { timeframeLabel } from '@/utils/timeframes';

export function MarketStats({ pair, quote, timeframe, provider }: { pair: PairOut; quote?: LiveOut; timeframe: Timeframe; provider: ProviderName | 'auto' }) {
  const daily = useDailyReference(pair.symbol, provider);
  const candles = useCandles({ pair: pair.symbol, timeframe, provider, limit: 1000 });
  const last = candles.data?.candles[candles.data.candles.length - 1];
  const dec = pair.price_decimals;
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-1">
      <StatCard label="Current price" value={formatPrice(quote?.mid, dec)} sub={quote ? `${quote.quote_type === 'bid_ask' ? 'mid of bid/ask' : 'provider mid price'}` : 'no quote'} />
      <StatCard label="Spread" value={quote?.spread_pips != null ? formatPips(quote.spread_pips) : '—'} sub={quote?.quote_type === 'mid_only' ? 'provider is mid-only' : undefined} />
      <StatCard label="Prev. 1D high / low" value={daily.data ? `${formatPrice(daily.data.prevHigh, dec)} / ${formatPrice(daily.data.prevLow, dec)}` : '—'} sub="last closed daily candle" />
      <StatCard label="Latest closed candle" value={last ? formatPrice(last.close, dec) : '—'} sub={last ? `O ${formatPrice(last.open, dec)} H ${formatPrice(last.high, dec)} L ${formatPrice(last.low, dec)} · ${formatUtc(last.timestamp)}` : 'none'} />
      <StatCard label="Timeframe" value={timeframeLabel(timeframe)} />
      <StatCard label="Provider" value={providerLabel(quote?.served_by ?? (provider === 'auto' ? undefined : provider))} sub={quote?.fallback_used ? `fallback for ${providerLabel(quote.requested_provider)}` : provider === 'auto' ? 'policy primary' : 'selected'} />
    </div>
  );
}
