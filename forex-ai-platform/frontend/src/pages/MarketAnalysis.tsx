import { useMemo, useState } from 'react';
import { CandlestickChart, type LineOverlay, type PriceLineSpec } from '@/components/charts/CandlestickChart';
import { AtrChart, MacdChart, RsiChart, type IndicatorRow } from '@/components/charts/IndicatorCharts';
import { TechnicalSummary } from '@/components/analysis/TechnicalSummary';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { MetaWarnings } from '@/components/common/MetaWarnings';
import { PageHeader } from '@/components/common/PageHeader';
import { TimeframeSelector } from '@/components/dashboard/TimeframeSelector';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useActiveSettings, useCandles, usePairs, pairMeta } from '@/hooks/useMarketData';
import { useSettingsStore } from '@/store/settingsStore';
import { toChartCandles } from '@/utils/chartData';
import { COLORS, downsample } from '@/utils/chartTheme';
import { atr, bollinger, ema, macd, rsi, sma, supportResistance, technicalSummary, type Series } from '@/utils/indicators';
import { displaySymbol } from '@/utils/pairs';

const toLine = (times: number[], s: Series): Array<{ time: number; value: number }> =>
  times.flatMap((time, i) => { const v = s[i]; return v === null || v === undefined ? [] : [{ time, value: v }]; });

export function computeAnalysis(candles: ReturnType<typeof toChartCandles>) {
  const closes = candles.map((c) => c.close);
  const times = candles.map((c) => c.time);
  const m = macd(closes);
  const bb = bollinger(closes, 20, 2);
  const atrS = atr(candles, 14);
  const rsiS = rsi(closes, 14);
  const rows: IndicatorRow[] = candles.map((c, i) => ({
    t: new Date(c.time * 1000).toISOString().slice(5, 16).replace('T', ' '),
    rsi: rsiS[i], macd: m.macd[i], signal: m.signal[i], hist: m.histogram[i], atr: atrS[i],
  }));
  return {
    times, rows,
    ema20: ema(closes, 20), ema50: ema(closes, 50), sma200: sma(closes, 200), bb,
    levels: supportResistance(candles), readings: technicalSummary(candles),
  };
}

export default function MarketAnalysis() {
  const { pair, timeframe, provider } = useActiveSettings();
  const setTimeframe = useSettingsStore((s) => s.setTimeframe);
  const theme = useSettingsStore((s) => s.theme);
  const pairs = usePairs();
  const info = pairMeta(pairs.data, pair);
  const q = useCandles({ pair, timeframe, provider, limit: 1000 });
  const [show, setShow] = useState({ ema: true, sma: true, bb: false, sr: true });

  const candles = useMemo(() => toChartCandles(q.data?.candles ?? []), [q.data]);
  const a = useMemo(() => (candles.length >= 30 ? computeAnalysis(candles) : null), [candles]);

  const lines: LineOverlay[] = useMemo(() => {
    if (!a) return [];
    const out: LineOverlay[] = [];
    if (show.ema) { out.push({ id: 'ema20', color: COLORS.accent, data: toLine(a.times, a.ema20) }, { id: 'ema50', color: COLORS.warn, data: toLine(a.times, a.ema50) }); }
    if (show.sma) out.push({ id: 'sma200', color: COLORS.violet, width: 2, data: toLine(a.times, a.sma200) });
    if (show.bb) out.push({ id: 'bbu', color: COLORS.muted, dashed: true, data: toLine(a.times, a.bb.upper) }, { id: 'bbl', color: COLORS.muted, dashed: true, data: toLine(a.times, a.bb.lower) });
    return out;
  }, [a, show]);
  const priceLines: PriceLineSpec[] = useMemo(
    () => (a && show.sr ? a.levels.map((l) => ({ id: `${l.kind}-${l.price}`, price: l.price, color: l.kind === 'support' ? COLORS.bull : COLORS.bear, title: `${l.kind === 'support' ? 'S' : 'R'} ×${l.touches}`, style: 'dotted' as const })) : []),
    [a, show.sr],
  );
  const rows = useMemo(() => downsample(a?.rows ?? [], 400), [a]);
  const toggle = (k: keyof typeof show) => setShow((s) => ({ ...s, [k]: !s[k] }));

  return (
    <div className="space-y-4">
      <PageHeader title="Market Analysis" description={`${displaySymbol(pair)} indicators computed in the browser from valid candles returned by the backend.`} actions={<TimeframeSelector value={timeframe} onChange={setTimeframe} />} />
      {q.isLoading && <Skeleton className="h-[460px] w-full" />}
      {q.isError && <ErrorState error={q.error} onRetry={() => void q.refetch()} />}
      {q.isSuccess && (
        <>
          <MetaWarnings meta={q.data.meta} />
          {!a ? (
            <EmptyState title="Not enough candles for indicators" message={`${candles.length} candles returned; at least 30 are needed. Sync more history on the Data Providers page. No indicator values are invented.`} />
          ) : (
            <div className="grid gap-4 xl:grid-cols-3">
              <div className="space-y-4 xl:col-span-2">
                <Card>
                  <CardHeader className="flex-wrap">
                    <CardTitle>Price with overlays</CardTitle>
                    <div className="flex flex-wrap gap-3 text-xs text-muted">
                      {([['ema', 'EMA 20/50'], ['sma', 'SMA 200'], ['bb', 'Bollinger'], ['sr', 'Support/Resistance']] as const).map(([k, label]) => (
                        <label key={k} className="flex cursor-pointer items-center gap-1"><input type="checkbox" checked={show[k]} onChange={() => toggle(k)} />{label}</label>
                      ))}
                    </div>
                  </CardHeader>
                  <CardContent><CandlestickChart candles={candles} lines={lines} priceLines={priceLines} precision={info?.price_decimals ?? 5} height={380} theme={theme} resetKey={`${pair}-${timeframe}`} /></CardContent>
                </Card>
                <Card><CardContent className="space-y-4"><RsiChart data={rows} /><MacdChart data={rows} /><AtrChart data={rows} /></CardContent></Card>
              </div>
              <div className="space-y-4">
                <TechnicalSummary readings={a.readings} />
                <Card>
                  <CardHeader><CardTitle>Support and resistance</CardTitle></CardHeader>
                  <CardContent>
                    {a.levels.length === 0 ? <p className="text-xs text-muted">No clustered pivot levels found in this window.</p> : (
                      <ul className="space-y-1 text-sm">
                        {a.levels.map((l) => (
                          <li key={`${l.kind}-${l.price}`} className="flex justify-between"><span className={l.kind === 'support' ? 'text-bull' : 'text-bear'}>{l.kind}</span><span className="num">{l.price.toFixed(info?.price_decimals ?? 5)} <span className="text-muted">×{l.touches}</span></span></li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-2 text-xs text-muted">Levels are clustered swing pivots (5 bars each side) computed client-side.</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
