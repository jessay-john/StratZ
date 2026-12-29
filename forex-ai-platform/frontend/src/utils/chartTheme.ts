export const COLORS = { bull: '#22C55E', bear: '#EF4444', accent: '#3B82F6', warn: '#F59E0B', muted: '#94A3B8', violet: '#A78BFA', cyan: '#22D3EE' };
export interface ChartPalette { background: string; text: string; grid: string; border: string }
export const chartPalette = (theme: 'dark' | 'light'): ChartPalette =>
  theme === 'dark'
    ? { background: '#172033', text: '#94A3B8', grid: 'rgba(148,163,184,0.10)', border: '#243049' }
    : { background: '#FFFFFF', text: '#64748B', grid: 'rgba(100,116,139,0.12)', border: '#E2E8F0' };

/** Keeps at most `max` evenly spaced points (always keeps the last one). */
export function downsample<T>(items: T[], max = 800): T[] {
  if (items.length <= max) return items;
  const step = Math.ceil(items.length / max);
  const out = items.filter((_, i) => i % step === 0);
  if (out[out.length - 1] !== items[items.length - 1]) out.push(items[items.length - 1]);
  return out;
}
