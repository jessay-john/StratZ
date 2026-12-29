import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Trend } from '@/types/api';
import { providerLabel } from '@/utils/pairs';

export function DirectionBadge({ direction }: { direction?: string | null }) {
  if (direction === 'long') return <Badge tone="bull" className="text-sm"><ArrowUpRight className="h-3.5 w-3.5" />BUY</Badge>;
  if (direction === 'short') return <Badge tone="bear" className="text-sm"><ArrowDownRight className="h-3.5 w-3.5" />SELL</Badge>;
  return <Badge tone="warn" className="text-sm"><Minus className="h-3.5 w-3.5" />WAIT</Badge>;
}

export function TrendBadge({ trend }: { trend?: Trend | 'neutral' | null }) {
  if (trend === 'bullish') return <Badge tone="bull"><ArrowUpRight className="h-3 w-3" />Bullish</Badge>;
  if (trend === 'bearish') return <Badge tone="bear"><ArrowDownRight className="h-3 w-3" />Bearish</Badge>;
  return <Badge><Minus className="h-3 w-3" />{trend === 'range' ? 'Range' : 'Neutral'}</Badge>;
}

export function ProviderBadge({ provider, fallback }: { provider?: string | null; fallback?: boolean }) {
  return <Badge tone={fallback ? 'warn' : 'accent'}>{providerLabel(provider)}{fallback ? ' (fallback)' : ''}</Badge>;
}

export function InstrumentBadge({ cls }: { cls?: string }) {
  if (cls === 'onshore_cny') return <Badge title="Onshore yuan (CNY)">CNY onshore</Badge>;
  if (cls === 'offshore_cnh') return <Badge tone="warn" title="Offshore yuan (CNH) is a different instrument">CNH offshore</Badge>;
  return null;
}
