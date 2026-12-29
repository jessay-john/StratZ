import type { Num } from '@/types/api';

/** Decimal-safe numeric read: the API may send numbers or numeric strings. */
export function num(v: Num | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}
export function formatPrice(v: Num | null | undefined, decimals = 5): string {
  const n = num(v);
  return n === null ? '—' : n.toFixed(decimals);
}
export function formatPips(v: number | null | undefined): string {
  return v === null || v === undefined ? '—' : `${v.toFixed(1)} pips`;
}
export function formatPct(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return `${v > 0 ? '+' : ''}${v.toFixed(digits)}%`;
}
export function formatMoney(v: Num | null | undefined, currency = 'USD'): string {
  const n = num(v);
  return n === null ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n);
}
export function formatNumber(v: Num | null | undefined, digits = 2): string {
  const n = num(v);
  return n === null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}
export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
}
export function formatUtc(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : `${d.toISOString().slice(0, 19).replace('T', ' ')} UTC`;
}
export function timeAgo(iso?: string | null, now: number = Date.now()): string {
  if (!iso) return 'never';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
export const directionLabel = (d?: string | null): 'BUY' | 'SELL' | 'WAIT' => (d === 'long' ? 'BUY' : d === 'short' ? 'SELL' : 'WAIT');
