import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { DrawdownChart, EquityChart } from '@/components/charts/IndicatorCharts';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { useChannel } from '@/hooks/useChannel';
import { backtestService } from '@/services/backtestService';
import { downsample } from '@/utils/chartTheme';
import { formatUtc, num } from '@/utils/format';
import { MetricsGrid } from './MetricsGrid';
import { TradesTable } from './TradesTable';

const PAGE = 25;

export function BacktestResults({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  useChannel(`backtest:${id}`);
  const bt = useQuery({
    queryKey: ['backtest', id], queryFn: ({ signal }) => backtestService.get(id, signal), retry: false,
    refetchInterval: (q) => { const s = q.state.data?.data.status; return s === 'queued' || s === 'running' ? 2000 : false; },
  });
  const b = bt.data?.data;
  const done = b?.status === 'succeeded';
  const equity = useQuery({ queryKey: ['backtest', id, 'equity'], enabled: done, queryFn: ({ signal }) => backtestService.equity(id, signal), select: (r) => r.data, retry: false });
  const trades = useQuery({ queryKey: ['backtest', id, 'trades', page], enabled: done, queryFn: ({ signal }) => backtestService.trades(id, { page, page_size: PAGE }, signal), retry: false });
  const folds = useQuery({ queryKey: ['backtest', id, 'folds'], enabled: done && b?.mode === 'walk_forward', queryFn: ({ signal }) => backtestService.folds(id, signal), select: (r) => r.data, retry: false });

  const eq = useMemo(() => downsample((equity.data ?? []).map((p) => ({ t: p.ts.slice(0, 10), equity: num(p.equity) ?? 0 })), 800), [equity.data]);
  const dd = useMemo(() => downsample((equity.data ?? []).map((p) => ({ t: p.ts.slice(0, 10), drawdown: -Math.abs(num(p.drawdown_pct) ?? 0) })), 800), [equity.data]);

  if (bt.isLoading) return <Skeleton className="h-48 w-full" />;
  if (bt.isError) return <ErrorState error={bt.error} onRetry={() => void bt.refetch()} />;
  if (!b) return null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold">{b.name}</h2>
        <Badge tone={b.status === 'succeeded' ? 'bull' : b.status === 'failed' ? 'bear' : 'accent'}>{b.status}</Badge>
        <Badge>{b.mode === 'walk_forward' ? 'walk-forward' : 'single pass'}</Badge>
      </div>
      {(b.status === 'queued' || b.status === 'running') && (
        <div><div className="mb-1 flex justify-between text-xs text-muted"><span>Running…</span><span className="num">{Number(b.progress ?? 0).toFixed(0)}%</span></div><div className="h-2 rounded bg-panel"><div className="h-2 rounded bg-accent transition-all" style={{ width: `${Math.min(100, Number(b.progress ?? 0))}%` }} /></div></div>
      )}
      {b.status === 'failed' && <ErrorState error={new Error(b.error_message ?? 'The backtest failed on the backend.')} />}
      {done && (
        <>
          <MetricsGrid metrics={b.metrics} />
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardContent>{equity.isLoading ? <Skeleton className="h-60" /> : equity.isError ? <ErrorState error={equity.error} compact /> : eq.length === 0 ? <EmptyState title="No equity points returned" /> : <EquityChart data={eq} />}</CardContent></Card>
            <Card><CardContent>{equity.isError ? null : dd.length === 0 ? <EmptyState title="No drawdown data" /> : <DrawdownChart data={dd} />}</CardContent></Card>
          </div>
          {b.mode === 'walk_forward' && (
            <Card>
              <CardHeader><CardTitle>Walk-forward folds</CardTitle></CardHeader>
              <CardContent>
                {folds.isError && <ErrorState error={folds.error} compact />}
                {folds.data && (folds.data.length === 0 ? <p className="text-xs text-muted">No folds returned.</p> : (
                  <Table>
                    <THead><TR><TH>#</TH><TH>Train</TH><TH>Test</TH><TH>Params tried</TH><TH>Selected params</TH></TR></THead>
                    <TBody>{folds.data.map((f) => <TR key={f.fold_index}><TD>{f.fold_index}</TD><TD className="text-xs">{formatUtc(f.train_start).slice(0, 10)} → {formatUtc(f.train_end).slice(0, 10)}</TD><TD className="text-xs">{formatUtc(f.test_start).slice(0, 10)} → {formatUtc(f.test_end).slice(0, 10)}</TD><TD>{f.params_tried}</TD><TD className="num text-xs">{JSON.stringify(f.selected_params ?? {})}</TD></TR>)}</TBody>
                  </Table>
                ))}
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader><CardTitle>Trade history</CardTitle></CardHeader>
            <CardContent>
              {trades.isLoading && <Skeleton className="h-40" />}
              {trades.isError && <ErrorState error={trades.error} compact onRetry={() => void trades.refetch()} />}
              {trades.isSuccess && (trades.data.data.length === 0 ? <EmptyState title="No trades" message="The strategy produced no trades in this window." /> : <TradesTable trades={trades.data.data} page={page} pageSize={PAGE} total={trades.data.meta.total} onPage={setPage} />)}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
