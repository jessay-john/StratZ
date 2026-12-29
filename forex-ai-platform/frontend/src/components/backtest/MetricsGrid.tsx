import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/common/StatCard';
import { METRIC_KEYS, pickMetric, winRatePct } from '@/utils/backtest';

const fmt = (v: number | null, digits = 2, suffix = ''): string => (v === null ? '—' : `${v.toFixed(digits)}${suffix}`);

export function MetricsGrid({ metrics }: { metrics?: Record<string, unknown> | null }) {
  const m = (k: keyof typeof METRIC_KEYS) => pickMetric(metrics, [...METRIC_KEYS[k]]);
  const ret = m('totalReturn'); const dd = m('maxDrawdown'); const win = winRatePct(m('winRate')); const pf = m('profitFactor');
  const entries = metrics ? Object.entries(metrics).filter(([, v]) => typeof v !== 'object' || v === null) : [];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total return" value={fmt(ret, 2, '%')} tone={ret === null ? undefined : ret >= 0 ? 'bull' : 'bear'} />
        <StatCard label="Win rate" value={fmt(win, 1, '%')} />
        <StatCard label="Profit factor" value={fmt(pf, 2)} tone={pf === null ? undefined : pf >= 1 ? 'bull' : 'bear'} />
        <StatCard label="Max drawdown" value={fmt(dd === null ? null : Math.abs(dd), 2, '%')} tone={dd === null ? undefined : 'bear'} />
        <StatCard label="Total trades" value={fmt(m('trades'), 0)} />
        <StatCard label="Average profit" value={fmt(m('avgWin'))} />
        <StatCard label="Average loss" value={fmt(m('avgLoss'))} />
      </div>
      {metrics && entries.length > 0 && (
        <Card>
          <CardHeader><CardTitle>All metrics returned by the backend</CardTitle></CardHeader>
          <CardContent><dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2 lg:grid-cols-3">{entries.map(([k, v]) => <div key={k} className="flex justify-between gap-2"><dt className="text-muted">{k}</dt><dd className="num">{typeof v === 'number' ? v.toFixed(4).replace(/\.?0+$/, '') : String(v)}</dd></div>)}</dl></CardContent>
        </Card>
      )}
      {!metrics && <p className="text-xs text-muted">The backend returned no metrics object for this backtest.</p>}
    </div>
  );
}
