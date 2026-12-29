import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { QualityPanel, SyncLogsPanel } from '@/components/providers/DataPanels';
import { ProviderCard } from '@/components/providers/ProviderCard';
import { Skeleton } from '@/components/ui/skeleton';
import { usePairs, useProviders } from '@/hooks/useMarketData';
import { providerService } from '@/services/providerService';
import { PROVIDER_ORDER, summarizeProvider } from '@/utils/providers';

export default function DataProviders() {
  const providers = useProviders();
  const pairs = usePairs();
  const logs = useQuery({ queryKey: ['syncLogs', 'recent'], queryFn: ({ signal }) => providerService.syncLogs({ page_size: 200 }, signal), select: (r) => r.data, refetchInterval: 15_000, retry: false });
  const summaries = useMemo(
    () => PROVIDER_ORDER.map((n) => summarizeProvider(n, providers.data ?? [], logs.data ?? [], pairs.data ?? [])),
    [providers.data, logs.data, pairs.data],
  );
  return (
    <div className="space-y-4">
      <PageHeader title="Data Providers" description="Health, synchronization and data quality of the four providers, as reported by the backend. Credentials never leave the backend." />
      {providers.isLoading && <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-56" />)}</div>}
      {providers.isError && <ErrorState error={providers.error} onRetry={() => void providers.refetch()} />}
      {(providers.isSuccess || providers.isError) && (
        <div className="grid gap-4 md:grid-cols-2" data-testid="provider-grid">
          {summaries.map((s) => <ProviderCard key={s.name} name={s.name} summary={s} pairs={pairs.data ?? []} />)}
        </div>
      )}
      {logs.isError && <ErrorState error={logs.error} compact onRetry={() => void logs.refetch()} />}
      <SyncLogsPanel />
      <QualityPanel />
    </div>
  );
}
