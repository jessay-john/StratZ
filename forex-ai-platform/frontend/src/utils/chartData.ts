import type { Candle } from '@/types/api';

export interface ChartCandle { time: number; open: number; high: number; low: number; close: number }
export interface VolumeBar { time: number; value: number; up: boolean }

/** Converts API candles to chart candles: seconds since epoch, ascending, deduplicated, invalid rows dropped. */
export function toChartCandles(candles: Candle[]): ChartCandle[] {
  const byTime = new Map<number, ChartCandle>();
  for (const c of candles) {
    const time = Math.floor(Date.parse(c.timestamp) / 1000);
    if (!Number.isFinite(time)) continue;
    if (![c.open, c.high, c.low, c.close].every((v) => typeof v === 'number' && Number.isFinite(v))) continue;
    byTime.set(time, { time, open: c.open, high: c.high, low: c.low, close: c.close });
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time);
}

export function hasVolume(candles: Candle[]): boolean {
  return candles.some((c) => c.volume_type !== 'none' && typeof c.volume === 'number' && c.volume > 0);
}

export function toVolumeBars(candles: Candle[]): VolumeBar[] {
  const out: VolumeBar[] = [];
  for (const c of candles) {
    const time = Math.floor(Date.parse(c.timestamp) / 1000);
    if (!Number.isFinite(time) || c.volume_type === 'none' || typeof c.volume !== 'number') continue;
    out.push({ time, value: c.volume, up: c.close >= c.open });
  }
  return out.sort((a, b) => a.time - b.time);
}

/** Replace or append the live candle by open time. Returns a new array. */
export function applyLiveCandle(existing: ChartCandle[], live: ChartCandle): ChartCandle[] {
  const last = existing[existing.length - 1];
  if (!last || live.time > last.time) return [...existing, live];
  if (live.time === last.time) return [...existing.slice(0, -1), live];
  return existing; // older than the newest stored candle: ignore
}
