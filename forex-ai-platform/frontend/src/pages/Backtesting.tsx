import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BacktestForm } from '@/components/backtest/BacktestForm';
import { BacktestResults } from '@/components/backtest/BacktestResults';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePairs } from '@/hooks/useMarketData';
import { backtestService } from '@/services/backtestService';
import { useAnalysisStore } from '@/store/analysisStore';
import { formatDateTime } from '@/utils/format';
import { Disclaimer } from '@/components/common/Disclaimer';

export default function Backtesting() {
  const qc = useQueryClient();
  const pairs = usePairs();
  const current = useAnalysisStore((s) => s.lastBacktest);
  const setCurrent = useAnalysisStore((s) => s.setLastBacktest);
  const list = useQuery({ queryKey: ['backtests'], queryFn: ({ signal }) => backtestService.list({ page_size: 20 }, signal), select: (r) => r.data, retry: false });
  const create = useMutation({
    mutationFn: backtestService.create,
    onSuccess: (r) => { setCurrent(r.data.backtest_id); void qc.invalidateQueries({ queryKey: ['backtests'] }); },
  });
  return (
    <div className="space-y-4">
      <PageHeader title="Backtesting" description="Strategy validation on stored provider data. All figures are the backend's results; walk-forward and holdout rules are enforced server-side." />
      {pairs.isError && <ErrorState error={pairs.error} onRetry={() => void pairs.refetch()} />}
      {pairs.isSuccess && pairs.data.length > 0 && <BacktestForm pairs={pairs.data} busy={create.isPending} onSubmit={(b) => create.mutate(b)} />}
      {create.isError && <ErrorState error={create.error} />}
      <div className="grid gap-4 xl:grid-cols-4">
        <Card className="xl:col-span-1">
          <CardHeader><CardTitle>Previous backtests</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {list.isLoading && <Skeleton className="h-24" />}
            {list.isError && <ErrorState error={list.error} compact onRetry={() => void list.refetch()} />}
            {list.isSuccess && list.data.length === 0 && <p className="text-xs text-muted">None yet.</p>}
            {list.data?.map((b) => (
              <Button key={b.id} variant={b.id === current ? 'secondary' : 'ghost'} className="h-auto w-full justify-between py-2 text-left" onClick={() => setCurrent(b.id)}>
                <span className="min-w-0"><span className="block truncate text-sm">{b.name}</span><span className="block text-[11px] text-muted">{formatDateTime(b.created_at)}</span></span>
                <Badge tone={b.status === 'succeeded' ? 'bull' : b.status === 'failed' ? 'bear' : 'accent'}>{b.status}</Badge>
              </Button>
            ))}
          </CardContent>
        </Card>
        <div className="xl:col-span-3">
          {current ? <BacktestResults id={current} /> : <EmptyState title="No backtest selected" message="Run a backtest or pick one from the list. Results are loaded from the backend only." />}
        </div>
      </div>
      <Disclaimer>Backtests describe the past under modelled costs and do not predict future results.</Disclaimer>
    </div>
  );
}
