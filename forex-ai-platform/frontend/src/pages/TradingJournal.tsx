import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { usePairs } from '@/hooks/useMarketData';
import { journalService } from '@/services/journalService';
import { riskService } from '@/services/riskService';
import { useSettingsStore } from '@/store/settingsStore';
import { formatNumber, formatPrice, formatUtc } from '@/utils/format';
import { computeJournalStats, filterJournal, type JournalFilters } from '@/utils/journal';
import { displaySymbol } from '@/utils/pairs';

export default function TradingJournal() {
  const storedAccount = useSettingsStore((s) => s.paperAccountId);
  const pairs = usePairs();
  const accounts = useQuery({ queryKey: ['paper', 'accounts'], queryFn: ({ signal }) => riskService.accounts(signal), select: (r) => r.data, retry: false });
  const accountId = storedAccount ?? accounts.data?.[0]?.id;
  const names = useMemo(() => Object.fromEntries((pairs.data ?? []).map((p) => [p.id, p.symbol])), [pairs.data]);
  const trades = useQuery({ queryKey: ['journal', accountId, names], enabled: !!accountId, queryFn: ({ signal }) => journalService.trades(accountId as string, names, signal), retry: false });
  const [filters, setFilters] = useState<JournalFilters>({ outcome: 'all', pair: 'all' });
  const shown = useMemo(() => filterJournal(trades.data ?? [], filters), [trades.data, filters]);
  const stats = useMemo(() => computeJournalStats(shown), [shown]);
  const set = (patch: Partial<JournalFilters>) => setFilters((f) => ({ ...f, ...patch }));

  return (
    <div className="space-y-4">
      <PageHeader title="Trading Journal" description="Built from your real paper-trading positions, orders and signals stored by the backend." />
      {accounts.isLoading && <Skeleton className="h-24" />}
      {accounts.isError && <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />}
      {accounts.isSuccess && !accountId && <EmptyState title="No paper account" message="The journal needs a paper account. Paper trading is enabled in backend milestone MS-11 (FEATURE_PAPER_TRADING)." />}
      {accountId && (
        <>
          <Card className="grid gap-3 p-3 sm:grid-cols-4">
            <div><Label htmlFor="j-from">From</Label><Input id="j-from" type="date" onChange={(e) => set({ from: e.target.value })} /></div>
            <div><Label htmlFor="j-to">To</Label><Input id="j-to" type="date" onChange={(e) => set({ to: e.target.value })} /></div>
            <div><Label htmlFor="j-pair">Currency pair</Label><Select id="j-pair" value={filters.pair} onChange={(e) => set({ pair: e.target.value })}><option value="all">All pairs</option>{pairs.data?.map((p) => <option key={p.symbol} value={p.symbol}>{displaySymbol(p.symbol)}</option>)}</Select></div>
            <div><Label htmlFor="j-out">Outcome</Label><Select id="j-out" value={filters.outcome} onChange={(e) => set({ outcome: e.target.value as JournalFilters['outcome'] })}><option value="all">All</option><option value="win">Win</option><option value="loss">Loss</option><option value="breakeven">Break-even</option><option value="open">Open</option></Select></div>
          </Card>
          {trades.isLoading && <Skeleton className="h-48" />}
          {trades.isError && <ErrorState error={trades.error} onRetry={() => void trades.refetch()} />}
          {trades.isSuccess && (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                <StatCard label="Closed trades" value={stats.closed} />
                <StatCard label="Win rate" value={stats.winRate === null ? '—' : `${stats.winRate.toFixed(1)}%`} />
                <StatCard label="Total P/L" value={formatNumber(stats.totalPnl)} tone={stats.totalPnl >= 0 ? 'bull' : 'bear'} />
                <StatCard label="Average win" value={stats.avgWin === null ? '—' : formatNumber(stats.avgWin)} />
                <StatCard label="Average loss" value={stats.avgLoss === null ? '—' : formatNumber(stats.avgLoss)} />
              </div>
              <div className="grid gap-4 xl:grid-cols-3">
                <Card className="xl:col-span-2">
                  <CardHeader><CardTitle>Trades</CardTitle><Badge>{shown.length}</Badge></CardHeader>
                  <CardContent>
                    {shown.length === 0 ? <EmptyState title="No trades match" message="No paper trades exist for these filters." /> : (
                      <Table>
                        <THead><TR><TH>Opened</TH><TH>Pair</TH><TH>Side</TH><TH className="text-right">Entry</TH><TH className="text-right">Exit</TH><TH className="text-right">P/L</TH><TH>Outcome</TH><TH>Strategy</TH></TR></THead>
                        <TBody>{shown.map((t) => (
                          <TR key={t.id}>
                            <TD className="text-xs">{formatUtc(t.openedAt)}</TD><TD>{t.pair === '—' ? t.pair : displaySymbol(t.pair)}</TD>
                            <TD><Badge tone={t.side === 'buy' ? 'bull' : 'bear'}>{t.side.toUpperCase()}</Badge></TD>
                            <TD className="num text-right">{formatPrice(t.entry)}</TD><TD className="num text-right">{formatPrice(t.exit)}</TD>
                            <TD className={`num text-right ${(t.pnl ?? 0) >= 0 ? 'text-bull' : 'text-bear'}`}>{t.pnl === null ? '—' : t.pnl.toFixed(2)}</TD>
                            <TD><Badge tone={t.outcome === 'win' ? 'bull' : t.outcome === 'loss' ? 'bear' : 'neutral'}>{t.outcome}</Badge></TD>
                            <TD className="text-xs">{t.strategy ?? '—'}</TD>
                          </TR>
                        ))}</TBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
                <div className="space-y-4">
                  <Card>
                    <CardHeader><CardTitle>Performance patterns</CardTitle></CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <p className="text-xs text-muted">Statistics computed from the closed trades above, not AI output.</p>
                      {stats.byPair.length === 0 ? <p className="text-xs text-muted">No closed trades yet.</p> : (
                        <ul className="space-y-1">{stats.byPair.map((p) => <li key={p.pair} className="flex justify-between"><span>{displaySymbol(p.pair)} <span className="text-xs text-muted">({p.trades}, {p.winRate.toFixed(0)}% wins)</span></span><span className={`num ${p.pnl >= 0 ? 'text-bull' : 'text-bear'}`}>{p.pnl.toFixed(2)}</span></li>)}</ul>
                      )}
                      {Object.keys(stats.byCloseReason).length > 0 && <p className="text-xs text-muted">Closed by: {Object.entries(stats.byCloseReason).map(([k, v]) => `${k} ${v}`).join(', ')}</p>}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader><CardTitle>AI insights and common mistakes</CardTitle><Badge tone="warn">unavailable</Badge></CardHeader>
                    <CardContent><p className="text-xs text-muted">The backend contract has no journal-insights endpoint (GET /api/journal/insights is unresolved), so no AI insights or mistake analysis are shown. Nothing is generated in the browser.</p></CardContent>
                  </Card>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
