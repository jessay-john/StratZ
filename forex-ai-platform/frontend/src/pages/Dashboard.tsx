import { useMemo } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { MainChartPanel } from '@/components/dashboard/MainChartPanel';
import { MarketOverviewCards } from '@/components/dashboard/MarketOverviewCards';
import { MarketStats } from '@/components/dashboard/MarketStats';
import { Skeleton } from '@/components/ui/skeleton';
import { useActiveSettings, useLiveQuotes, usePairs } from '@/hooks/useMarketData';
import { useSettingsStore } from '@/store/settingsStore';

export default function Dashboard() {
  const { pair, timeframe, provider } = useActiveSettings();
  const setPair = useSettingsStore((s) => s.setPair);
  const setTimeframe = useSettingsStore((s) => s.setTimeframe);
  const pairs = usePairs();
  const symbols = useMemo(() => pairs.data?.map((p) => p.symbol) ?? [], [pairs.data]);
  const views = useLiveQuotes(symbols, provider);
  const selected = pairs.data?.find((p) => p.symbol === pair) ?? pairs.data?.[0];
  const selectedView = views[symbols.indexOf(selected?.symbol ?? '')];

  return (
    <div>
      <PageHeader title="Overview" description="Live prices and charts from your backend. Values are never hardcoded or simulated." />
      {pairs.isLoading && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36" />)}</div>}
      {pairs.isError && <ErrorState error={pairs.error} onRetry={() => void pairs.refetch()} />}
      {pairs.isSuccess && pairs.data.length === 0 && (
        <EmptyState title="No active currency pairs" message="The backend returned an empty pair list. Seed the database (make seed) to load EURUSD, USDJPY and USDCNY." />
      )}
      {pairs.isSuccess && pairs.data.length > 0 && selected && (
        <div className="space-y-4">
          <MarketOverviewCards pairs={pairs.data} views={views} provider={provider} selected={selected.symbol} onSelect={setPair} />
          <div className="grid gap-4 xl:grid-cols-4">
            <div className="xl:col-span-3"><MainChartPanel pair={selected} timeframe={timeframe} provider={provider} onTimeframe={setTimeframe} /></div>
            <MarketStats pair={selected} quote={selectedView?.quote} timeframe={timeframe} provider={provider} />
          </div>
        </div>
      )}
    </div>
  );
}
