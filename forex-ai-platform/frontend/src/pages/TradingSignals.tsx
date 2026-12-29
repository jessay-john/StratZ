import { useState } from 'react';
import { RunAnalysisBar } from '@/components/analysis/RunAnalysisBar';
import { Disclaimer } from '@/components/common/Disclaimer';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { RunsTable } from '@/components/signals/RunsTable';
import { SignalResultCard } from '@/components/signals/SignalResultCard';
import { SignalsTable } from '@/components/signals/SignalsTable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAnalysisRun } from '@/hooks/useAnalysisRun';
import { pairMeta, useActiveSettings, usePairs } from '@/hooks/useMarketData';
import type { AnalysisRunCreate, Timeframe } from '@/types/api';
import { cn } from '@/utils/cn';
import { displaySymbol } from '@/utils/pairs';
import { TIMEFRAMES } from '@/utils/timeframes';

const DEFAULT_TFS: Timeframe[] = ['4h', '1h', '15m', '5m'];

export default function TradingSignals() {
  const { pair, provider } = useActiveSettings();
  const pairs = usePairs();
  const decimals = pairMeta(pairs.data, pair)?.price_decimals ?? 5;
  const ctrl = useAnalysisRun('signals', pair);
  const [tfs, setTfs] = useState<Timeframe[]>(DEFAULT_TFS);
  const [useLlm, setUseLlm] = useState(true);

  const run = () => {
    const body: AnalysisRunCreate = { pair, timeframes: tfs, provider: provider === 'auto' ? undefined : provider, mode: 'analysis', options: { use_llm: useLlm } };
    ctrl.start.mutate(body);
  };
  const toggle = (tf: Timeframe) => setTfs((cur) => (cur.includes(tf) ? cur.filter((x) => x !== tf) : [...cur, tf]));

  return (
    <div className="space-y-4">
      <PageHeader title="AI Trading Signals" description={`${displaySymbol(pair)} · the response of the backend agent pipeline, shown unmodified. Signals are informational and never executed automatically.`} />
      <Card>
        <CardContent className="space-y-3">
          <div>
            <p className="mb-1 text-xs text-muted">Timeframe configuration sent to the backend</p>
            <div className="flex flex-wrap gap-1">
              {TIMEFRAMES.map((t) => (
                <button key={t.value} onClick={() => toggle(t.value)} aria-pressed={tfs.includes(t.value)} className={cn('rounded px-2.5 py-1 text-xs font-medium', tfs.includes(t.value) ? 'bg-accent text-white' : 'bg-panel text-muted hover:text-fg')}>{t.label}</button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" checked={useLlm} onChange={(e) => setUseLlm(e.target.checked)} />Include the LLM review and narrative (the numbers always come from deterministic code)</label>
        </CardContent>
      </Card>
      <RunAnalysisBar ctrl={{ ...ctrl, busy: ctrl.busy || tfs.length === 0 }} onRun={run} />
      {tfs.length === 0 && <p className="text-xs text-warn">Select at least one timeframe.</p>}
      {ctrl.resultQuery.isLoading && <Skeleton className="h-64 w-full" />}
      {ctrl.result ? <SignalResultCard result={ctrl.result} decimals={decimals} /> : !ctrl.busy && !ctrl.resultQuery.isLoading && <EmptyState title="No signal yet" message="Press RUN AI ANALYSIS. A WAIT signal means the backend found no valid setup; it is a result, not an error." />}
      <Tabs defaultValue="signals">
        <TabsList><TabsTrigger value="signals">Signal history</TabsTrigger><TabsTrigger value="runs">Analysis runs</TabsTrigger></TabsList>
        <TabsContent value="signals"><Card><CardHeader><CardTitle>Stored signals</CardTitle></CardHeader><CardContent><SignalsTable pair={pair} /></CardContent></Card></TabsContent>
        <TabsContent value="runs"><Card><CardHeader><CardTitle>Recent runs for {displaySymbol(pair)}</CardTitle></CardHeader><CardContent><RunsTable pair={pair} selected={ctrl.runId} onSelect={ctrl.select} /></CardContent></Card></TabsContent>
      </Tabs>
      <Disclaimer />
    </div>
  );
}
