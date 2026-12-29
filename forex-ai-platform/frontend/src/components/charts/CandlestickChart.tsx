import { ColorType, CrosshairMode, LineStyle, createChart, type IChartApi, type IPriceLine, type ISeriesApi, type SeriesMarker, type Time, type UTCTimestamp } from 'lightweight-charts';
import { useEffect, useRef } from 'react';
import { chartPalette, COLORS } from '@/utils/chartTheme';
import type { ChartCandle, VolumeBar } from '@/utils/chartData';

export interface PriceLineSpec { id: string; price: number; color: string; title?: string; style?: 'solid' | 'dashed' | 'dotted'; width?: 1 | 2 | 3 | 4 }
export interface MarkerSpec { time: number; position: 'aboveBar' | 'belowBar' | 'inBar'; color: string; shape: 'arrowUp' | 'arrowDown' | 'circle' | 'square'; text?: string }
export interface LineOverlay { id: string; color: string; width?: 1 | 2 | 3 | 4; dashed?: boolean; data: Array<{ time: number; value: number }> }

export interface CandlestickChartProps {
  candles: ChartCandle[];
  volume?: VolumeBar[];
  liveCandle?: ChartCandle | null;
  priceLines?: PriceLineSpec[];
  markers?: MarkerSpec[];
  lines?: LineOverlay[];
  height?: number;
  precision?: number;
  theme?: 'dark' | 'light';
  /** Changing this value refits the visible range (for example pair or timeframe). */
  resetKey?: string;
}

const LINE_STYLES = { solid: LineStyle.Solid, dashed: LineStyle.Dashed, dotted: LineStyle.Dotted } as const;
const ts = (t: number) => t as UTCTimestamp;

export function CandlestickChart({ candles, volume, liveCandle, priceLines, markers, lines, height = 420, precision = 5, theme = 'dark', resetKey }: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const priceLineRefs = useRef<IPriceLine[]>([]);
  const overlayRefs = useRef<Map<string, ISeriesApi<'Line'>>>(new Map());
  const fittedKey = useRef<string | undefined>(undefined);
  const lastTime = useRef<number>(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const p = chartPalette(theme);
    const chart = createChart(el, {
      width: el.clientWidth, height,
      layout: { background: { type: ColorType.Solid, color: p.background }, textColor: p.text },
      grid: { vertLines: { color: p.grid }, horzLines: { color: p.grid } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: p.border },
      timeScale: { borderColor: p.border, timeVisible: true, secondsVisible: false },
    });
    chartRef.current = chart;
    seriesRef.current = chart.addCandlestickSeries({
      upColor: COLORS.bull, downColor: COLORS.bear, borderVisible: false, wickUpColor: COLORS.bull, wickDownColor: COLORS.bear,
      priceFormat: { type: 'price', precision, minMove: 10 ** -precision },
    });
    const ro = new ResizeObserver(() => chart.applyOptions({ width: el.clientWidth }));
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null; seriesRef.current = null; volumeRef.current = null;
      priceLineRefs.current = []; overlayRefs.current = new Map();
    };
    // The chart instance is created once; data and options are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const p = chartPalette(theme);
    chart.applyOptions({
      height,
      layout: { background: { type: ColorType.Solid, color: p.background }, textColor: p.text },
      grid: { vertLines: { color: p.grid }, horzLines: { color: p.grid } },
      rightPriceScale: { borderColor: p.border }, timeScale: { borderColor: p.border },
    });
  }, [theme, height]);

  useEffect(() => {
    seriesRef.current?.applyOptions({ priceFormat: { type: 'price', precision, minMove: 10 ** -precision } });
  }, [precision]);

  useEffect(() => {
    const s = seriesRef.current;
    if (!s) return;
    s.setData(candles.map((c) => ({ ...c, time: ts(c.time) })));
    lastTime.current = candles.length ? candles[candles.length - 1].time : 0;
    if (fittedKey.current !== resetKey && candles.length) {
      chartRef.current?.timeScale().fitContent();
      fittedKey.current = resetKey;
    }
  }, [candles, resetKey]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    if (!volume || volume.length === 0) {
      if (volumeRef.current) { chart.removeSeries(volumeRef.current); volumeRef.current = null; }
      return;
    }
    if (!volumeRef.current) {
      volumeRef.current = chart.addHistogramSeries({ priceFormat: { type: 'volume' }, priceScaleId: 'vol' });
      chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    }
    volumeRef.current.setData(volume.map((v) => ({ time: ts(v.time), value: v.value, color: v.up ? 'rgba(34,197,94,0.45)' : 'rgba(239,68,68,0.45)' })));
  }, [volume]);

  useEffect(() => {
    if (!liveCandle || !seriesRef.current) return;
    if (liveCandle.time < lastTime.current) return; // the chart rejects updates older than the newest bar
    seriesRef.current.update({ ...liveCandle, time: ts(liveCandle.time) });
    lastTime.current = liveCandle.time;
  }, [liveCandle]);

  useEffect(() => {
    const s = seriesRef.current;
    if (!s) return;
    priceLineRefs.current.forEach((l) => s.removePriceLine(l));
    priceLineRefs.current = (priceLines ?? []).map((l) =>
      s.createPriceLine({ price: l.price, color: l.color, lineWidth: l.width ?? 1, lineStyle: LINE_STYLES[l.style ?? 'dashed'], axisLabelVisible: true, title: l.title ?? '' }),
    );
  }, [priceLines]);

  useEffect(() => {
    const s = seriesRef.current;
    if (!s) return;
    const sorted: SeriesMarker<Time>[] = [...(markers ?? [])]
      .sort((a, b) => a.time - b.time)
      .map((m) => ({ time: ts(m.time), position: m.position, color: m.color, shape: m.shape, text: m.text }));
    s.setMarkers(sorted);
  }, [markers]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const wanted = new Set((lines ?? []).map((l) => l.id));
    overlayRefs.current.forEach((series, id) => { if (!wanted.has(id)) { chart.removeSeries(series); overlayRefs.current.delete(id); } });
    (lines ?? []).forEach((l) => {
      let series = overlayRefs.current.get(l.id);
      if (!series) {
        series = chart.addLineSeries({ color: l.color, lineWidth: l.width ?? 1, lineStyle: l.dashed ? LineStyle.Dashed : LineStyle.Solid, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
        overlayRefs.current.set(l.id, series);
      }
      series.setData(l.data.map((d) => ({ time: ts(d.time), value: d.value })));
    });
  }, [lines]);

  return <div ref={containerRef} style={{ height }} className="w-full" data-testid="candlestick-chart" />;
}
