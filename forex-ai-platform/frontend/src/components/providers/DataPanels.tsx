import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { providerService } from '@/services/providerService';
import type { ProviderName } from '@/types/api';
import { formatDateTime, formatNumber } from '@/utils/format';
import { displaySymbol, providerLabel } from '@/utils/pairs';
import { PROVIDER_ORDER } from '@/utils/providers';

const ProviderFilter = ({ value, onChange }: { value: ProviderName | ''; onChange: (v: ProviderName | '') => void }) => (
  <Select aria-label="Filter by provider" className="w-44" value={value} onChange={(e) => onChange(e.target.value as ProviderName | '')}>
    <option value="">All providers</option>{PROVIDER_ORDER.map((p) => <option key={p} value={p}>{providerLabel(p)}</option>)}
  </Select>
);

export function SyncLogsPanel() {
  const [provider, setProvider] = useState<ProviderName | ''>('');
  const [status, setStatus] = useState('');
  const q = useQuery({ queryKey: ['syncLogs', provider, status], queryFn: ({ signal }) => providerService.syncLogs({ provider: provider || undefined, status: status || undefined, page_size: 25 }, signal), select: (r) => r.data, refetchInterval: 10_000, retry: false });
  return (
    <Card>
      <CardHeader className="flex-wrap"><CardTitle>Synchronization logs</CardTitle>
        <div className="flex gap-2"><ProviderFilter value={provider} onChange={setProvider} />
          <Select aria-label="Filter by status" className="w-36" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{['queued', 'running', 'success', 'partial', 'failed', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
      </CardHeader>
      <CardContent>
        {q.isLoading && <Skeleton className="h-32" />}
        {q.isError && <ErrorState error={q.error} onRetry={() => void q.refetch()} />}
        {q.isSuccess && (q.data.length === 0 ? <EmptyState title="No sync jobs yet" message="Start a synchronization on one of the provider cards." /> : (
          <Table>
            <THead><TR><TH>Started</TH><TH>Provider</TH><TH>Pair</TH><TH>Type</TH><TH className="text-right">Fetched</TH><TH className="text-right">New</TH><TH className="text-right">Dup.</TH><TH className="text-right">Rejected</TH><TH>Status</TH></TR></THead>
            <TBody>{q.data.map((l) => (
              <TR key={l.id}>
                <TD className="text-xs">{formatDateTime(l.started_at)}</TD><TD>{providerLabel(l.provider)}</TD><TD>{l.currency_pair ? displaySymbol(l.currency_pair) : '—'}</TD>
                <TD className="text-xs">{l.data_type}{l.timeframe ? ` ${l.timeframe}` : ''}</TD>
                <TD className="num text-right">{formatNumber(l.records_fetched, 0)}</TD><TD className="num text-right">{formatNumber(l.records_inserted, 0)}</TD><TD className="num text-right">{formatNumber(l.records_duplicate, 0)}</TD><TD className="num text-right">{formatNumber(l.records_rejected, 0)}</TD>
                <TD><Badge tone={l.sync_status === 'success' ? 'bull' : l.sync_status === 'failed' ? 'bear' : l.sync_status === 'partial' ? 'warn' : 'accent'} title={l.error_message ?? ''}>{l.sync_status}</Badge></TD>
              </TR>
            ))}</TBody>
          </Table>
        ))}
      </CardContent>
    </Card>
  );
}

export function QualityPanel() {
  const [provider, setProvider] = useState<ProviderName | ''>('');
  const [severity, setSeverity] = useState('');
  const summary = useQuery({ queryKey: ['quality', 'summary'], queryFn: ({ signal }) => providerService.qualitySummary(signal), select: (r) => r.data, retry: false });
  const issues = useQuery({ queryKey: ['quality', provider, severity], queryFn: ({ signal }) => providerService.quality({ provider: provider || undefined, severity: severity || undefined, resolved: false, page_size: 25 }, signal), select: (r) => r.data, retry: false });
  return (
    <Card>
      <CardHeader className="flex-wrap"><CardTitle>Data quality</CardTitle>
        <div className="flex gap-2"><ProviderFilter value={provider} onChange={setProvider} />
          <Select aria-label="Filter by severity" className="w-36" value={severity} onChange={(e) => setSeverity(e.target.value)}><option value="">All severities</option>{['error', 'warning', 'info'].map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
      </CardHeader>
      <CardContent className="space-y-4">
        {summary.isSuccess && summary.data.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {summary.data.map((s) => (
              <div key={`${s.provider}-${s.pair}`} className="rounded-md bg-panel p-2 text-xs">
                <div className="flex justify-between"><span>{providerLabel(s.provider)} · {displaySymbol(s.pair)}</span><Badge tone={s.score >= 85 ? 'bull' : s.score >= 70 ? 'warn' : 'bear'}>{s.score.toFixed(0)}</Badge></div>
                <p className="mt-1 text-muted">{s.open_errors} errors · {s.open_warnings} warnings open</p>
              </div>
            ))}
          </div>
        )}
        {summary.isError && <ErrorState error={summary.error} compact />}
        {issues.isLoading && <Skeleton className="h-24" />}
        {issues.isError && <ErrorState error={issues.error} onRetry={() => void issues.refetch()} />}
        {issues.isSuccess && (issues.data.length === 0 ? <EmptyState title="No open quality issues" /> : (
          <Table>
            <THead><TR><TH>Time</TH><TH>Provider</TH><TH>Pair</TH><TH>Issue</TH><TH>Severity</TH><TH>Description</TH></TR></THead>
            <TBody>{issues.data.map((i) => (
              <TR key={i.id}><TD className="text-xs">{formatDateTime(i.timestamp)}</TD><TD>{providerLabel(i.provider)}</TD><TD>{i.pair ? displaySymbol(i.pair) : '—'}</TD><TD className="text-xs">{i.issue_type.replace(/_/g, ' ')}</TD>
                <TD><Badge tone={i.severity === 'error' ? 'bear' : i.severity === 'warning' ? 'warn' : 'neutral'}>{i.severity}</Badge></TD><TD className="max-w-md truncate text-xs" title={i.issue_description}>{i.issue_description}</TD></TR>
            ))}</TBody>
          </Table>
        ))}
      </CardContent>
    </Card>
  );
}
