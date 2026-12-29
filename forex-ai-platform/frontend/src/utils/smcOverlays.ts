import type { MarkerSpec, PriceLineSpec } from '@/components/charts/CandlestickChart';
import type { SmcAnalysis } from '@/types/api';
import { COLORS } from './chartTheme';

export interface OverlayOptions { orderBlocks: boolean; fvg: boolean; liquidity: boolean; structure: boolean; premiumDiscount: boolean; hideMitigated: boolean }
export const DEFAULT_OVERLAYS: OverlayOptions = { orderBlocks: true, fvg: true, liquidity: true, structure: true, premiumDiscount: true, hideMitigated: true };

/** Greatest candle open time that is <= t; null when t is before the first candle. Markers must sit on real bars. */
export function snapToCandle(times: number[], t: number): number | null {
  if (times.length === 0 || t < times[0]) return null;
  let lo = 0; let hi = times.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (times[mid] <= t) lo = mid; else hi = mid - 1;
  }
  return times[lo];
}

const toSec = (iso: string): number => Math.floor(Date.parse(iso) / 1000);
export const isBuySide = (kind: string): boolean => kind === 'equal_highs' || kind === 'prev_day_high' || kind === 'session_high';
const MAX_PER_TYPE = 8;

/** Turns REAL backend SMC results into chart overlays. Nothing is generated: no data in, no overlay out. */
export function buildSmcOverlays(smc: SmcAnalysis | undefined, candleTimes: number[], o: OverlayOptions = DEFAULT_OVERLAYS): { priceLines: PriceLineSpec[]; markers: MarkerSpec[] } {
  const priceLines: PriceLineSpec[] = [];
  const markers: MarkerSpec[] = [];
  if (!smc) return { priceLines, markers };

  if (o.orderBlocks) {
    smc.order_blocks.filter((b) => !(o.hideMitigated && b.mitigated)).slice(-MAX_PER_TYPE).forEach((b, i) => {
      const color = b.direction === 'bullish' ? COLORS.bull : COLORS.bear;
      priceLines.push({ id: `ob-${i}-hi`, price: b.zone_high, color, style: 'dashed', title: `OB ${b.direction === 'bullish' ? '▲' : '▼'}` });
      priceLines.push({ id: `ob-${i}-lo`, price: b.zone_low, color, style: 'dashed' });
    });
  }
  if (o.fvg) {
    smc.fair_value_gaps.filter((g) => !(o.hideMitigated && g.filled_pct >= 1)).slice(-MAX_PER_TYPE).forEach((g, i) => {
      const color = g.direction === 'bullish' ? COLORS.cyan : COLORS.violet;
      priceLines.push({ id: `fvg-${i}-hi`, price: g.gap_high, color, style: 'dotted', title: 'FVG' });
      priceLines.push({ id: `fvg-${i}-lo`, price: g.gap_low, color, style: 'dotted' });
    });
  }
  if (o.liquidity) {
    smc.liquidity_pools.slice(-MAX_PER_TYPE).forEach((p, i) => {
      const buy = isBuySide(p.kind);
      priceLines.push({ id: `lq-${i}`, price: p.level, color: buy ? COLORS.warn : COLORS.accent, style: p.swept ? 'dotted' : 'solid', width: p.swept ? 1 : 2, title: `${buy ? 'BSL' : 'SSL'}${p.swept ? ' swept' : ''}` });
      if (p.swept && p.swept_at) {
        const t = snapToCandle(candleTimes, toSec(p.swept_at));
        if (t !== null) markers.push({ time: t, position: buy ? 'aboveBar' : 'belowBar', color: COLORS.warn, shape: 'circle', text: 'Sweep' });
      }
    });
  }
  if (o.premiumDiscount && smc.premium_discount) {
    const pd = smc.premium_discount;
    priceLines.push({ id: 'pd-hi', price: pd.range_high, color: COLORS.bear, style: 'solid', title: 'Premium' });
    priceLines.push({ id: 'pd-eq', price: pd.equilibrium, color: COLORS.muted, style: 'dashed', title: 'EQ' });
    priceLines.push({ id: 'pd-lo', price: pd.range_low, color: COLORS.bull, style: 'solid', title: 'Discount' });
  }
  if (o.structure) {
    smc.structure_events.slice(-12).forEach((e) => {
      const t = snapToCandle(candleTimes, toSec(e.confirmed_at));
      if (t === null) return;
      const bull = e.direction === 'bullish';
      markers.push({ time: t, position: bull ? 'belowBar' : 'aboveBar', color: bull ? COLORS.bull : COLORS.bear, shape: bull ? 'arrowUp' : 'arrowDown', text: e.kind === 'BOS' ? 'BOS' : 'CHoCH' });
    });
  }
  return { priceLines, markers };
}
