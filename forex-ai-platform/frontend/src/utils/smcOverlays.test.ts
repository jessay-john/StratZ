import { describe, expect, it } from 'vitest';
import type { SmcAnalysis } from '@/types/api';
import { DEFAULT_OVERLAYS, buildSmcOverlays, snapToCandle } from './smcOverlays';

const times = [100, 160, 220, 280];
const smc: SmcAnalysis = {
  timeframe: '15m', trend_state: 'bullish', swings: [],
  structure_events: [{ kind: 'BOS', direction: 'bullish', level: 1.1, broken_swing_time: '1970-01-01T00:01:00Z', confirmed_at: new Date(170 * 1000).toISOString() }],
  order_blocks: [
    { direction: 'bullish', zone_low: 1.09, zone_high: 1.092, origin_time: '', created_at: '', mitigated: false, strength: 0.7 },
    { direction: 'bearish', zone_low: 1.12, zone_high: 1.122, origin_time: '', created_at: '', mitigated: true, strength: 0.5 },
  ],
  fair_value_gaps: [{ direction: 'bullish', gap_low: 1.1, gap_high: 1.101, formed_at: '', filled_pct: 0.2 }],
  liquidity_pools: [{ kind: 'equal_highs', level: 1.13, touches: 3, swept: true, swept_at: new Date(230 * 1000).toISOString() }, { kind: 'prev_day_low', level: 1.08, touches: 1, swept: false }],
  premium_discount: { range_low: 1.08, range_high: 1.13, equilibrium: 1.105, zone_of_last_close: 'discount' },
};

describe('snapToCandle', () => {
  it('uses the latest candle at or before the time', () => {
    expect(snapToCandle(times, 170)).toBe(160);
    expect(snapToCandle(times, 160)).toBe(160);
    expect(snapToCandle(times, 999)).toBe(280);
  });
  it('returns null before the first candle or without candles', () => {
    expect(snapToCandle(times, 50)).toBeNull();
    expect(snapToCandle([], 10)).toBeNull();
  });
});

describe('buildSmcOverlays', () => {
  it('draws nothing when the backend returned nothing', () => {
    expect(buildSmcOverlays(undefined, times)).toEqual({ priceLines: [], markers: [] });
  });
  it('hides mitigated order blocks by default and shows them on request', () => {
    const hidden = buildSmcOverlays(smc, times, DEFAULT_OVERLAYS).priceLines.filter((l) => l.id.startsWith('ob-'));
    expect(hidden).toHaveLength(2);
    const all = buildSmcOverlays(smc, times, { ...DEFAULT_OVERLAYS, hideMitigated: false }).priceLines.filter((l) => l.id.startsWith('ob-'));
    expect(all).toHaveLength(4);
  });
  it('labels buy-side and sell-side liquidity and marks the sweep on a real candle', () => {
    const o = buildSmcOverlays(smc, times);
    const titles = o.priceLines.map((l) => l.title);
    expect(titles).toContain('BSL swept');
    expect(titles).toContain('SSL');
    expect(o.markers.some((m) => m.text === 'Sweep' && times.includes(m.time))).toBe(true);
  });
  it('places BOS on the candle that contains its confirmation time', () => {
    const m = buildSmcOverlays(smc, times).markers.find((x) => x.text === 'BOS');
    expect(m?.time).toBe(160);
    expect(m?.shape).toBe('arrowUp');
  });
  it('adds premium, equilibrium and discount lines', () => {
    const t = buildSmcOverlays(smc, times).priceLines.map((l) => l.title);
    expect(t).toContain('Premium');
    expect(t).toContain('EQ');
    expect(t).toContain('Discount');
  });
  it('respects the layer switches', () => {
    const off = { orderBlocks: false, fvg: false, liquidity: false, structure: false, premiumDiscount: false, hideMitigated: true };
    expect(buildSmcOverlays(smc, times, off)).toEqual({ priceLines: [], markers: [] });
  });
});
