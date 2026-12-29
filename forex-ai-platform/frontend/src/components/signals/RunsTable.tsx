import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { analysisService } from '@/services/analysisService';
import { formatDateTime } from '@/utils/format';
import { displaySymbol } from '@/utils/pairs';

export function RunsTable({ pair, onSelect, selected }: { pair: string; onSelect: (id: string) => void; selected?: string }) {
  const q = useQuery({ queryKey: ['analysis', 'runs', pair], queryFn: ({ signal }) => analysisService.listRuns({ pair, page_size: 25 }, signal), select: (r) => r.data, retry: false });
  if (q.isLoading) return <Skeleton className="h-32 w-full" />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  if (!q.data || q.data.length === 0) return <EmptyState title="No analysis runs for this pair" />;
  return (
    <Table>
      <THead><TR><TH>As of</TH><TH>Pair</TH><TH>Mode</TH><TH>Status</TH><TH>Outcome</TH><TH /></TR></THead>
      <TBody>
        {q.data.map((r) => (
          <TR key={r.id} className={r.id === selected ? 'bg-accent/10' : ''}>
            <TD className="text-xs">{formatDateTime(r.as_of)}</TD><TD>{displaySymbol(r.pair)}</TD><TD>{r.mode}</TD>
            <TD><Badge tone={r.status === 'failed' ? 'bear' : r.status === 'succeeded' ? 'bull' : 'neutral'}>{r.status}</Badge></TD>
            <TD>{r.outcome ?? '—'}</TD>
            <TD><Button size="sm" variant="outline" onClick={() => onSelect(r.id)}>View</Button></TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
