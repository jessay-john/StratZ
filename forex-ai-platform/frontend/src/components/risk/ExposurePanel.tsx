import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { usePairs } from '@/hooks/useMarketData';
import { riskService } from '@/services/riskService';
import { useSettingsStore } from '@/store/settingsStore';
import type { PairOut, PositionOut } from '@/types/api';
import { formatNumber, num } from '@/utils/format';
import { displaySymbol } from '@/utils/pairs';

export function groupExposure(positions: PositionOut[], pairs: PairOut[] | undefined): Array<{ pair: string; long: number; short: number; count: number }> {
  const names = new Map((pairs ?? []).map((p) => [p.id, p.symbol]));
  const map = new Map<string, { pair: string; long: number; short: number; count: number }>();
  for (const p of positions.filter((x) => x.status === 'open')) {
    const key = p.pair ?? (p.pair_id !== undefined ? names.get(p.pair_id) : undefined) ?? 'UNKNOWN';
    const row = map.get(key) ?? { pair: key, long: 0, short: 0, count: 0 };
    const units = num(p.units) ?? 0;
    if (p.side === 'buy') row.long += units; else row.short += units;
    row.count += 1;
    map.set(key, row);
  }
  return [...map.values()];
}

export function ExposurePanel() {
  const accountId = useSettingsStore((s) => s.paperAccountId);
  const pairs = usePairs();
  const accounts = useQuery({ queryKey: ['paper', 'accounts'], queryFn: ({ signal }) => riskService.accounts(signal), select: (r) => r.data, retry: false });
  const id = accountId ?? accounts.data?.[0]?.id;
  const q = useQuery({ queryKey: ['paper', 'positions', id], enabled: !!id, queryFn: ({ signal }) => riskService.positions(id as string, signal), select: (r) => r.data, retry: false, refetchInterval: 30_000 });
  return (
    <Card>
      <CardHeader><CardTitle>Portfolio exposure (paper account)</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        {accounts.isLoading && <Skeleton className="h-16 w-full" />}
        {accounts.isError && <ErrorState error={accounts.error} compact />}
        {!id && accounts.isSuccess && <EmptyState title="No paper account" message="Exposure is read from paper positions." />}
        {q.isError && <ErrorState error={q.error} compact onRetry={() => void q.refetch()} />}
        {q.isSuccess && (() => {
          const rows = groupExposure(q.data, pairs.data);
          return rows.length === 0 ? <p className="text-sm text-muted">No open positions.</p> : (
            <ul className="space-y-1 text-sm">{rows.map((r) => <li key={r.pair} className="flex justify-between"><span>{displaySymbol(r.pair)} <span className="text-xs text-muted">({r.count})</span></span><span className="num"><span className="text-bull">{formatNumber(r.long, 0)}</span> / <span className="text-bear">{formatNumber(r.short, 0)}</span> units</span></li>)}</ul>
          );
        })()}
        <p className="text-xs text-muted">Maximum drawdown is reported per backtest (Backtesting page). The backend exposes no live drawdown endpoint.</p>
      </CardContent>
    </Card>
  );
}
