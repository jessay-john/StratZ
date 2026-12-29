import { useEffect, useMemo, useState } from 'react';
import { SmcLevelsPanel } from '@/components/analysis/SmcLevelsPanel';
import { RunAnalysisBar } from '@/components/analysis/RunAnalysisBar';
import { CandlestickChart } from '@/components/charts/CandlestickChart';
import { Disclaimer } from '@/components/common/Disclaimer';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { TimeframeSelector } from '@/components/dashboard/TimeframeSelector';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAnalysisRun } from '@/hooks/useAnalysisRun';
import { pairMeta, useActiveSettings, useCandles, usePairs } from '@/hooks/useMarketData';
import { useSettingsStore } from '@/store/settingsStore';
import type { AnalysisRunCreate, Timeframe } from '@/types/api';
import { toChartCandles } from '@/utils/chartData';
import { DEFAULT_OVERLAYS, buildSmcOverlays, type OverlayOptions } from '@/utils/smcOverlays';
import { displaySymbol } from '@/utils/pairs';
import { MTF_ROLES, TIMEFRAMES } from '@/utils/timeframes';

const LABELS: Array<[keyof OverlayOptions, string]> = [
  ['orderBlocks', 'Order blocks'], ['fvg', 'Fair value gaps'], ['liquidity', 'Liquidity / sweeps'],
  ['structure', 'BOS / CHoCH'], ['premiumDiscount', 'Premium / discount'], ['hideMitigated', 'Hide mitigated'],
];

export default function SMCAnalysis() {
  const { pair, provider } = useActiveSettings();
  const theme = useSettingsStore((s) => s.theme);
  const pairs = usePairs();
  const info = pairMeta(pairs.data, pair);
  const decimals = info?.price_decimals ?? 5;
  const ctrl = useAnalysisRun('smc', pair);
  const result = ctrl.result;
  const available = useMemo(() => TIMEFRAMES.map((t) => t.value).filter((tf) => result?.smc?.[tf]), [result]);
  const [tf, setTf] = useState<Timeframe>('15m');
  useEffect(() => { if (available.length && !available.includes(tf)) setTf(available.includes('15m') ? '15m' : available[0]); }, [available, tf]);
  const [overlay, setOverlay] = useState<OverlayOptions>(DEFAULT_OVERLAYS);

  const candlesQ = useCandles({ pair, timeframe: tf, provider, limit: 800, enabled: !!result });
  const candles = useMemo(() => toChartCandles(candlesQ.data?.candles ?? []), [candlesQ.data]);
  const smc = result?.smc?.[tf];
  const overlays = useMemo(() => buildSmcOverlays(smc, candles.map((c) => c.time), overlay), [smc, candles, overlay]);

  const run = () => {
    const body: AnalysisRunCreate = { pair, timeframes: MTF_ROLES.map((r) => r.tf), provider: provider === 'auto' ? undefined : provider, mode: 'analysis', options: { use_llm: false } };
    ctrl.start.mutate(body);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="SMC Analysis" description={`${displaySymbol(pair)} · order blocks, fair value gaps, liquidity, BOS and CHoCH exactly as returned by the backend.`} actions={available.length > 0 ? <TimeframeSelector value={tf} onChange={setTf} options={available} /> : undefined} />
      <RunAnalysisBar ctrl={ctrl} onRun={run} label="RUN SMC ANALYSIS" />
      {ctrl.resultQuery.isLoading && <Skeleton className="h-64 w-full" />}
      {!result && !ctrl.busy && !ctrl.resultQuery.isLoading && <EmptyState title="No SMC data yet" message="Run an analysis. The terminal draws only levels that the backend returns and never generates order blocks or liquidity levels itself." />}
      {result && !smc && <EmptyState title="No SMC result for this timeframe" message="The analysis result has no SMC section for the selected timeframe." />}
      {result && smc && (
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="space-y-4 xl:col-span-2">
            <Card>
              <CardHeader className="flex-wrap">
                <CardTitle>{displaySymbol(pair)} · overlays</CardTitle>
                <div className="flex flex-wrap gap-3 text-xs text-muted">
                  {LABELS.map(([k, label]) => <label key={k} className="flex cursor-pointer items-center gap-1"><input type="checkbox" checked={overlay[k]} onChange={() => setOverlay((o) => ({ ...o, [k]: !o[k] }))} />{label}</label>)}
                </div>
              </CardHeader>
              <CardContent>
                {candlesQ.isLoading && <Skeleton className="h-[460px] w-full" />}
                {candlesQ.isError && <ErrorState error={candlesQ.error} onRetry={() => void candlesQ.refetch()} />}
                {candlesQ.isSuccess && candles.length === 0 && <EmptyState title="No candles for this timeframe" message="Levels cannot be drawn without candles from the backend." />}
                {candles.length > 0 && <CandlestickChart candles={candles} priceLines={overlays.priceLines} markers={overlays.markers} precision={decimals} height={460} theme={theme} resetKey={`${pair}-${tf}`} />}
              </CardContent>
            </Card>
            <Disclaimer />
          </div>
          <SmcLevelsPanel smc={smc} decimals={decimals} />
        </div>
      )}
    </div>
  );
}
