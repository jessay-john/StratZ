import { RefreshCw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { MarketsTable, filterRows, sortRows, type SortKey } from '@/components/forex/MarketsTable';
import { ConnectionStatus } from '@/components/layout/ConnectionStatus';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useLiveQuotes, usePairs, useProviders } from '@/hooks/useMarketData';
import { useSettingsStore } from '@/store/settingsStore';
import type { ProviderName } from '@/types/api';
import { providerLabel } from '@/utils/pairs';

export default function ForexMarkets() {
  const navigate = useNavigate();
  const pair = useSettingsStore((s) => s.pair);
  const setPair = useSettingsStore((s) => s.setPair);
  const globalProvider = useSettingsStore((s) => s.provider);
  const [provider, setProvider] = useState<ProviderName | 'auto'>(globalProvider);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('pair');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const pairs = usePairs();
  const providers = useProviders();
  const symbols = useMemo(() => pairs.data?.map((p) => p.symbol) ?? [], [pairs.data]);
  const views = useLiveQuotes(symbols, provider);
  const rows = useMemo(() => (pairs.data ?? []).map((p, i) => ({ pair: p, view: views[i] })), [pairs.data, views]);
  const shown = useMemo(() => sortRows(filterRows(rows, search), sortKey, sortDir), [rows, search, sortKey, sortDir]);

  const onSort = (k: SortKey) => { if (k === sortKey) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); else { setSortKey(k); setSortDir('asc'); } };
  const refresh = () => { void pairs.refetch(); views.forEach((v) => void v.query.refetch()); };
  const providerOptions: ProviderName[] = providers.data?.map((p) => p.name) ?? ['dukascopy', 'twelve_data', 'alpha_vantage', 'oanda'];

  return (
    <div>
      <PageHeader
        title="Forex Markets"
        description="Bid, ask and spread per pair. Choosing a provider shows only that provider; a pair it does not offer is reported, never substituted."
        actions={<><ConnectionStatus /><Button variant="secondary" size="sm" onClick={refresh}><RefreshCw className="h-4 w-4" />Refresh</Button></>}
      />
      <Card className="mb-3 flex flex-wrap items-center gap-3 p-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
          <Input aria-label="Search currency pairs" placeholder="Search pairs (EURUSD)" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select aria-label="Filter by provider" className="w-48" value={provider} onChange={(e) => setProvider(e.target.value as ProviderName | 'auto')}>
          <option value="auto">Provider: auto (policy)</option>
          {providerOptions.map((p) => <option key={p} value={p}>{providerLabel(p)}</option>)}
        </Select>
      </Card>
      {pairs.isLoading && <Skeleton className="h-48 w-full" />}
      {pairs.isError && <ErrorState error={pairs.error} onRetry={() => void pairs.refetch()} />}
      {pairs.isSuccess && shown.length === 0 && <EmptyState title="No pairs to show" message={search ? 'No pair matches your search.' : 'The backend returned no active pairs.'} />}
      {pairs.isSuccess && shown.length > 0 && (
        <Card>
          <MarketsTable rows={shown} sortKey={sortKey} sortDir={sortDir} onSort={onSort} selected={pair} onSelect={(s) => { setPair(s); navigate('/'); }} />
        </Card>
      )}
    </div>
  );
}
