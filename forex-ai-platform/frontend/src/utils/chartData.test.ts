import { describe, expect, it } from 'vitest';
import type { Candle } from '@/types/api';
import { applyLiveCandle, hasVolume, toChartCandles, toVolumeBars } from './chartData';

const c = (timestamp: string, o = 1, h = 2, l = 0.5, cl = 1.5, volume?: number, vt: Candle['volume_type'] = 'none'): Candle => ({ timestamp, open: o, high: h, low: l, close: cl, volume, volume_type: vt });

describe('chart data', () => {
  it('sorts ascending, converts to epoch seconds and drops invalid rows', () => {
    const out = toChartCandles([c('2026-01-01T00:01:00Z'), c('2026-01-01T00:00:00Z'), c('not a date'), { ...c('2026-01-01T00:02:00Z'), close: Number.NaN }]);
    expect(out.map((x) => x.time)).toEqual([1767225600, 1767225660]);
  });
  it('removes duplicate timestamps', () => {
    expect(toChartCandles([c('2026-01-01T00:00:00Z'), c('2026-01-01T00:00:00Z')])).toHaveLength(1);
  });
  it('returns an empty array for no candles (nothing is invented)', () => {
    expect(toChartCandles([])).toEqual([]);
  });
  it('only reports volume when the backend provides it', () => {
    expect(hasVolume([c('2026-01-01T00:00:00Z')])).toBe(false);
    expect(hasVolume([c('2026-01-01T00:00:00Z', 1, 2, 0.5, 1.5, 120, 'tick_count')])).toBe(true);
    expect(toVolumeBars([c('2026-01-01T00:00:00Z', 1, 2, 0.5, 1.5, 120, 'tick_count')])[0].up).toBe(true);
  });
  it('replaces or appends the live candle and ignores older ones', () => {
    const base = toChartCandles([c('2026-01-01T00:00:00Z'), c('2026-01-01T00:01:00Z')]);
    expect(applyLiveCandle(base, { ...base[1], close: 9 })[1].close).toBe(9);
    expect(applyLiveCandle(base, { ...base[1], time: base[1].time + 60 })).toHaveLength(3);
    expect(applyLiveCandle(base, { ...base[0], close: 7 })).toHaveLength(2);
  });
});
