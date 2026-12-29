import { StatusDot, type DotStatus } from '@/components/common/StatusDot';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PairOut, ProviderName } from '@/types/api';
import { formatDateTime, formatNumber, timeAgo } from '@/utils/format';
import { PROVIDER_ROLES, displaySymbol, providerLabel } from '@/utils/pairs';
import type { ProviderSummary } from '@/utils/providers';
import { SyncDialog } from './SyncDialog';

export function connectionOf(s: ProviderSummary): { dot: DotStatus; label: string } {
  if (!s.reported) return { dot: 'idle', label: 'Not reported by backend' };
  const i = s.info;
  if (!i) return { dot: 'idle', label: 'Unknown' };
  if (!i.configured) return { dot: 'warn', label: 'Not configured' };
  if (i.status === 'disabled') return { dot: 'down', label: 'Disabled' };
  if (i.circuit_state === 'open' || i.status === 'degraded') return { dot: 'warn', label: i.circuit_state === 'open' ? 'Circuit open' : 'Degraded' };
  return { dot: 'up', label: 'Connected' };
}

export function ProviderCard({ name, summary, pairs }: { name: ProviderName; summary: ProviderSummary; pairs: PairOut[] }) {
  const c = connectionOf(summary);
  const rl = summary.info?.rate_limit;
  return (
    <Card data-testid={`provider-${name}`}>
      <CardHeader>
        <div><CardTitle className="text-base">{providerLabel(name)}</CardTitle><p className="text-xs text-muted">{PROVIDER_ROLES[name]}</p></div>
        <span className="flex items-center gap-2 text-xs"><StatusDot status={c.dot} />{c.label}</span>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div><dt className="text-muted">Last synchronization</dt><dd title={formatDateTime(summary.lastSyncAt)}>{summary.lastSyncAt ? timeAgo(summary.lastSyncAt) : 'never'}</dd></div>
          <div><dt className="text-muted">Records fetched (recent jobs)</dt><dd className="num">{formatNumber(summary.recordsFetched, 0)}</dd></div>
          <div><dt className="text-muted">Failed jobs</dt><dd className={summary.failedJobs ? 'text-bear' : ''}>{summary.failedJobs}</dd></div>
          <div><dt className="text-muted">Rate limit</dt><dd className="num">{rl ? `${rl.remaining_minute ?? '?'}/${rl.per_minute} per min${rl.daily_budget ? ` · ${rl.remaining_daily ?? '?'}/${rl.daily_budget} daily` : ''}` : '—'}</dd></div>
        </dl>
        <div>
          <p className="mb-1 text-xs text-muted">Available currency pairs</p>
          <div className="flex flex-wrap gap-1">
            {summary.availablePairs.map((p) => <Badge key={p} tone="bull">{displaySymbol(p)}</Badge>)}
            {summary.unavailablePairs.map((p) => <Badge key={p} title="Not offered by this provider">{displaySymbol(p)} ✕</Badge>)}
            {summary.availablePairs.length + summary.unavailablePairs.length === 0 && <span className="text-xs text-muted">none reported</span>}
          </div>
        </div>
        {summary.lastErrors.length > 0 && <ul className="space-y-1 text-xs text-bear" aria-label="API errors">{summary.lastErrors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
        <div className="flex justify-end"><SyncDialog provider={name} info={summary.info} pairs={pairs} /></div>
      </CardContent>
    </Card>
  );
}
