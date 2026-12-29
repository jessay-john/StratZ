import type { ReactNode } from 'react';
import { CheckCircle2, CircleDashed, Loader2, Play, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorState } from '@/components/common/ErrorState';
import type { useAnalysisRun } from '@/hooks/useAnalysisRun';
import { formatDateTime } from '@/utils/format';

export type AnalysisController = ReturnType<typeof useAnalysisRun>;

function NodeIcon({ status }: { status: string }) {
  if (status === 'succeeded') return <CheckCircle2 className="h-4 w-4 text-bull" />;
  if (status === 'failed' || status === 'timeout') return <XCircle className="h-4 w-4 text-bear" />;
  if (status === 'running') return <Loader2 className="h-4 w-4 animate-spin text-accent" />;
  return <CircleDashed className="h-4 w-4 text-muted" />;
}

export function RunAnalysisBar({ ctrl, onRun, label = 'RUN AI ANALYSIS', children }: { ctrl: AnalysisController; onRun: () => void; label?: string; children?: ReactNode }) {
  const run = ctrl.run;
  const tone = run?.status === 'failed' ? 'bear' : run?.status === 'succeeded' ? 'bull' : run?.status === 'degraded' ? 'warn' : 'accent';
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={onRun} disabled={ctrl.busy} aria-label={label}>
            {ctrl.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}{ctrl.busy ? 'ANALYSING…' : label}
          </Button>
          {ctrl.busy && ctrl.runId && <Button variant="outline" size="sm" onClick={() => ctrl.cancel.mutate()}>Cancel</Button>}
          {run && <Badge tone={tone}>{run.status}{run.outcome ? ` · ${run.outcome}` : ''}</Badge>}
          {run && <span className="text-xs text-muted">as of {formatDateTime(run.as_of)}</span>}
          {children}
        </div>
        {run?.progress && run.progress.length > 0 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Agent progress">
            {run.progress.map((n) => <li key={n.node} className="flex items-center gap-1"><NodeIcon status={n.status} />{n.node}</li>)}
          </ul>
        )}
        {ctrl.start.isError && <ErrorState error={ctrl.start.error} />}
        {ctrl.runQuery.isError && <ErrorState error={ctrl.runQuery.error} onRetry={() => void ctrl.runQuery.refetch()} />}
        {run?.status === 'failed' && run.error && <p className="text-sm text-bear">Run failed: {run.error.code}. {run.error.message}</p>}
        {ctrl.resultQuery.isError && <ErrorState error={ctrl.resultQuery.error} onRetry={() => void ctrl.resultQuery.refetch()} />}
        {run?.warnings?.map((w) => <p key={w.code} className="text-xs text-warn">{w.code}: {w.message}</p>)}
      </CardContent>
    </Card>
  );
}
