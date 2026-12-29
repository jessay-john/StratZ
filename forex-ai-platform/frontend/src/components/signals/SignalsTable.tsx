import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { DirectionBadge } from '@/components/common/badges';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { analysisService } from '@/services/analysisService';
import { useSettingsStore } from '@/store/settingsStore';
import { formatDateTime, formatPrice } from '@/utils/format';
import { displaySymbol } from '@/utils/pairs';

const PAPER = import.meta.env.VITE_ENABLE_PAPER_TRADING === 'true';

export function SignalsTable({ pair }: { pair?: string }) {
  const qc = useQueryClient();
  const accountId = useSettingsStore((s) => s.paperAccountId);
  const q = useQuery({ queryKey: ['signals', pair ?? 'all'], queryFn: ({ signal }) => analysisService.signals({ pair, page_size: 50 }, signal), select: (r) => r.data, retry: false });
  const decide = useMutation({
    mutationFn: (v: { id: string; decision: 'approve' | 'reject' }) => analysisService.decide(v.id, { decision: v.decision, account_id: accountId ?? undefined }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['signals'] }),
  });
  if (q.isLoading) return <Skeleton className="h-32 w-full" />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  if (!q.data || q.data.length === 0) return <EmptyState title="No signals stored" message="Signals appear here when an analysis run ends with a trade idea that passed the risk checks." />;
  return (
    <>
      {decide.isError && <ErrorState error={decide.error} compact className="mb-2" />}
      <Table>
        <THead><TR><TH>Created</TH><TH>Pair</TH><TH>Signal</TH><TH className="text-right">Entry</TH><TH className="text-right">Stop</TH><TH className="text-right">TP1</TH><TH className="text-right">Conf.</TH><TH>Status</TH>{PAPER && <TH />}</TR></THead>
        <TBody>
          {q.data.map((s) => (
            <TR key={s.id}>
              <TD className="text-xs">{formatDateTime(s.created_at)}</TD>
              <TD>{s.pair ? displaySymbol(s.pair) : s.pair_id ?? '—'}</TD>
              <TD><DirectionBadge direction={s.direction} /></TD>
              <TD className="num text-right">{formatPrice(s.entry_price)}</TD>
              <TD className="num text-right">{formatPrice(s.stop_loss)}</TD>
              <TD className="num text-right">{formatPrice(s.take_profits?.[0]?.price)}</TD>
              <TD className="num text-right">{(s.confidence * 100).toFixed(0)}%</TD>
              <TD><Badge tone={s.status === 'proposed' ? 'accent' : s.status === 'approved' || s.status === 'executed_paper' ? 'bull' : 'neutral'}>{s.status}</Badge></TD>
              {PAPER && (
                <TD className="space-x-1 whitespace-nowrap">
                  {s.status === 'proposed' && (
                    <>
                      <Button size="sm" variant="bull" disabled={decide.isPending || !accountId} title={accountId ? 'Approve for PAPER trading only' : 'Select a paper account in Risk Management first'} onClick={() => { if (window.confirm('Approve this signal for paper trading? No real order is placed.')) decide.mutate({ id: s.id, decision: 'approve' }); }}>Approve (paper)</Button>
                      <Button size="sm" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate({ id: s.id, decision: 'reject' })}>Reject</Button>
                    </>
                  )}
                </TD>
              )}
            </TR>
          ))}
        </TBody>
      </Table>
    </>
  );
}
