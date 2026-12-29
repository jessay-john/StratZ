import { useMemo } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { MetaWarnings } from '@/components/common/MetaWarnings';
import { ProviderBadge } from '@/components/common/badges';
import { CandlestickChart } from '@/components/charts/CandlestickChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useCandles, useLiveCandle } from '@/hooks/useMarketData';
import { useSettingsStore } from '@/store/settingsStore';
import type { PairOut, ProviderName, Timeframe } from '@/types/api';
import { hasVolume, toChartCandles, toVolumeBars } from '@/utils/chartData';
import { displaySymbol } from '@/utils/pairs';
import { timeframeLabel } from '@/utils/timeframes';
import { TimeframeSelector } from './TimeframeSelector';

export function MainChartPanel({ pair, timeframe, provider, onTimeframe, height = 460 }: { pair: PairOut; timeframe: Timeframe; provider: ProviderName | 'auto'; onTimeframe: (t: Timeframe) => void; height?: number }) {
  const theme = useSettingsStore((s) => s.theme);
  const q = useCandles({ pair: pair.symbol, timeframe, provider, limit: 1000 });
  const served = q.data?.data.provider;
  const live = useLiveCandle(pair.symbol, served, timeframe);
  const candles = useMemo(() => toChartCandles(q.data?.candles ?? []), [q.data]);
  const volume = useMemo(() => (q.data && hasVolume(q.data.candles) ? toVolumeBars(q.data.candles) : undefined), [q.data]);
  return (
    <Card>
      <CardHeader className="flex-wrap">
        <CardTitle>{displaySymbol(pair.symbol)} · {timeframeLabel(timeframe)} {served && <span className="ml-2"><ProviderBadge provider={served} /></span>}</CardTitle>
        <TimeframeSelector value={timeframe} onChange={onTimeframe} />
      </CardHeader>
      <CardContent>
        {q.isLoading && <Skeleton style={{ height }} className="w-full" />}
        {q.isError && <ErrorState error={q.error} onRetry={() => void q.refetch()} />}
        {q.isSuccess && (
          <>
            <MetaWarnings meta={q.data.meta} />
            {candles.length === 0 ? (
              <EmptyState title="No candles returned" message={`The backend holds no ${timeframeLabel(timeframe)} candles for ${displaySymbol(pair.symbol)}${provider === 'auto' ? '' : ' from this provider'}. Nothing is invented: run a sync on the Data Providers page.`} />
            ) : (
              <CandlestickChart candles={candles} volume={volume} liveCandle={live} precision={pair.price_decimals} height={height} theme={theme} resetKey={`${pair.symbol}-${timeframe}-${served ?? ''}`} />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
