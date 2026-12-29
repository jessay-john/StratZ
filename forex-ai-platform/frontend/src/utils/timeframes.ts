import type { Timeframe } from '@/types/api';

export const TIMEFRAMES: ReadonlyArray<{ value: Timeframe; label: string; minutes: number }> = [
  { value: '1m', label: '1M', minutes: 1 },
  { value: '5m', label: '5M', minutes: 5 },
  { value: '15m', label: '15M', minutes: 15 },
  { value: '30m', label: '30M', minutes: 30 },
  { value: '1h', label: '1H', minutes: 60 },
  { value: '4h', label: '4H', minutes: 240 },
  { value: '1d', label: '1D', minutes: 1440 },
  { value: '1w', label: '1W', minutes: 10080 },
];
export const timeframeLabel = (tf: string): string => TIMEFRAMES.find((t) => t.value === tf)?.label ?? tf.toUpperCase();
export const timeframeMinutes = (tf: Timeframe): number => TIMEFRAMES.find((t) => t.value === tf)?.minutes ?? 1;
/** Multi-timeframe roles used by the MTF page (spec: 4H direction, 1H structure, 15M setup, 5M entry). */
export const MTF_ROLES: ReadonlyArray<{ tf: Timeframe; role: string }> = [
  { tf: '4h', role: 'Overall market direction' },
  { tf: '1h', role: 'Market structure' },
  { tf: '15m', role: 'Trading setup' },
  { tf: '5m', role: 'Entry confirmation' },
];
