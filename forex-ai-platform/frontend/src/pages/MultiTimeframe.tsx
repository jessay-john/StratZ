import { useMemo } from 'react';
import { RunAnalysisBar } from '@/components/analysis/RunAnalysisBar';
import { TimeframeBiasCard } from '@/components/analysis/TimeframeBiasCard';
import { DirectionBadge, TrendBadge } from '@/components/common/badges';
import { Disclaimer } from '@/components/common/Disclaimer';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAnalysisRun } from '@/hooks/useAnalysisRun';
import { pairMeta, useActiveSettings, usePairs } from '@/hooks/useMarketData';
import type { AnalysisRunCreate } from '@/types/api';
import { formatPrice, num } from '@/utils/format';
import { displaySymbol } from '@/utils/pairs';
import { MTF_ROLES } from '@/utils/timeframes';

export default function MultiTimeframe() {
  const { pair, provider } = useActiveSettings();
  const pairs = usePairs();
  const decimals = pairMeta(pairs.data, pair)?.price_decimals ?? 5;
  const ctrl = useAnalysisRun('mtf', pair);
  const result = ctrl.result;

  const run = () => {
    const body: AnalysisRunCreate = { pair, timeframes: MTF_ROLES.map((r) => r.tf), provider: provider === 'auto' ? undefined : provider, mode: 'analysis', options: { use_llm: false } };
    ctrl.start.mutate(body);
  };
  const idea = result?.idea;
  const alignment = result?.mtf?.alignment_score ?? null;
  const tfCards = useMemo(() => MTF_ROLES, []);

  return (
    <div className="space-y-4">
      <PageHeader title="Multi-Timeframe Analysis" description={`${displaySymbol(pair)} · 4H direction, 1H structure, 15M setup, 5M entry confirmation. Results come from the backend analysis run.`} />
      <RunAnalysisBar ctrl={ctrl} onRun={run} label="RUN MTF ANALYSIS" />
      {ctrl.resultQuery.isLoading && <Skeleton className="h-48 w-full" />}
      {!result && !ctrl.resultQuery.isLoading && !ctrl.busy && (
        <EmptyState title="No analysis yet" message="Run an analysis to load the multi-timeframe bias and structure from the backend. Nothing is shown until the backend returns it." />
      )}
      {result && (
        <>
          <Card>
            <CardHeader><CardTitle>Higher-timeframe alignment</CardTitle>{result.mtf && <TrendBadge trend={result.mtf.htf_bias} />}</CardHeader>
            <CardContent className="space-y-2">
              {alignment !== null ? (
                <div>
                  <div className="mb-1 flex justify-between text-xs text-muted"><span>Alignment score</span><span className="num">{(alignment * 100).toFixed(0)}%</span></div>
                  <div className="h-2 rounded bg-panel" role="progressbar" aria-valuenow={Math.round(alignment * 100)} aria-valuemin={0} aria-valuemax={100}><div className="h-2 rounded bg-accent" style={{ width: `${Math.round(alignment * 100)}%` }} /></div>
                </div>
              ) : <p className="text-xs text-muted">The backend did not return an alignment score.</p>}
              {result.mtf?.notes?.map((n, i) => <p key={i} className="text-xs text-muted">• {n}</p>)}
              {result.degraded && <p className="text-xs text-warn">This result is degraded (see warnings).</p>}
            </CardContent>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            {tfCards.map(({ tf, role }) => <TimeframeBiasCard key={tf} tf={tf} role={role} bias={result.mtf?.biases[tf]} smc={result.smc?.[tf]} decimals={decimals} />)}
          </div>
          <Card>
            <CardHeader><CardTitle>Entry conditions</CardTitle>{idea && <DirectionBadge direction={idea.direction} />}</CardHeader>
            <CardContent className="space-y-2 text-sm">
              {!idea && <p className="text-xs text-muted">The backend returned no trade idea for this run (outcome: {result.outcome}).</p>}
              {idea && idea.direction === 'none' && <p>No entry: {idea.no_trade_reason ?? 'the strategy found no setup'}.</p>}
              {idea && idea.direction !== 'none' && (
                <dl className="grid grid-cols-2 gap-1 text-xs sm:grid-cols-4">
                  <div><dt className="text-muted">Entry ({idea.entry_type ?? '—'})</dt><dd className="num">{formatPrice(idea.entry, decimals)}</dd></div>
                  <div><dt className="text-muted">Stop loss</dt><dd className="num">{formatPrice(idea.stop_loss, decimals)}</dd></div>
                  <div><dt className="text-muted">Target 1</dt><dd className="num">{formatPrice(idea.take_profits[0]?.price, decimals)}</dd></div>
                  <div><dt className="text-muted">Confidence</dt><dd className="num">{num(idea.confidence) !== null ? `${((num(idea.confidence) ?? 0) * 100).toFixed(0)}%` : '—'}</dd></div>
                </dl>
              )}
              {idea && idea.evidence_refs.length > 0 && <div className="flex flex-wrap gap-1">{idea.evidence_refs.map((e) => <span key={e} className="rounded bg-panel px-2 py-0.5 text-xs text-muted">{e}</span>)}</div>}
            </CardContent>
          </Card>
          <Disclaimer />
        </>
      )}
    </div>
  );
}
