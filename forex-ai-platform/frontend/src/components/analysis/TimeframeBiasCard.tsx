import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendBadge } from '@/components/common/badges';
import type { SmcAnalysis, Timeframe, TimeframeBias } from '@/types/api';
import { formatDateTime } from '@/utils/format';
import { isBuySide } from '@/utils/smcOverlays';
import { timeframeLabel } from '@/utils/timeframes';

export const STRUCTURE_LABEL: Record<string, string> = { HH_HL: 'Higher highs / higher lows', LH_LL: 'Lower highs / lower lows', mixed: 'Mixed structure' };

export function TimeframeBiasCard({ tf, role, bias, smc, decimals }: { tf: Timeframe; role: string; bias?: TimeframeBias; smc?: SmcAnalysis; decimals: number }) {
  const lastEvent = smc?.structure_events[smc.structure_events.length - 1];
  const openPools = smc?.liquidity_pools.filter((p) => !p.swept) ?? [];
  const buySide = openPools.filter((p) => isBuySide(p.kind)).length;
  return (
    <Card data-testid={`bias-${tf}`}>
      <CardHeader><CardTitle>{timeframeLabel(tf)} · {role}</CardTitle>{bias ? <TrendBadge trend={bias.trend} /> : <Badge>no data</Badge>}</CardHeader>
      <CardContent className="space-y-2 text-sm">
        {!bias && !smc && <p className="text-xs text-muted">The backend result has no analysis for this timeframe.</p>}
        {bias && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <dt className="text-muted">Structure</dt><dd>{STRUCTURE_LABEL[bias.structure] ?? bias.structure}</dd>
            <dt className="text-muted">Last close</dt><dd className="num">{bias.last_close.toFixed(decimals)}</dd>
            <dt className="text-muted">ATR</dt><dd className="num">{bias.atr.toFixed(decimals)}</dd>
            <dt className="text-muted">EMA slope / ATR</dt><dd className="num">{bias.ema_slope_atr.toFixed(3)}</dd>
            <dt className="text-muted">Candle</dt><dd>{formatDateTime(bias.candle_open)}</dd>
          </dl>
        )}
        {smc && (
          <div className="space-y-1 border-t border-line pt-2 text-xs">
            <p>{lastEvent ? <><Badge tone={lastEvent.direction === 'bullish' ? 'bull' : 'bear'}>{lastEvent.kind === 'BOS' ? 'BOS' : 'CHoCH'} {lastEvent.direction}</Badge> at <span className="num">{lastEvent.level.toFixed(decimals)}</span></> : 'No BOS / CHoCH reported'}</p>
            <p className="text-muted">Open liquidity: {buySide} buy-side, {openPools.length - buySide} sell-side · {smc.order_blocks.filter((b) => !b.mitigated).length} active order blocks · {smc.fair_value_gaps.length} FVG</p>
            {smc.premium_discount && <p className="text-muted">Last close in <span className="text-fg">{smc.premium_discount.zone_of_last_close}</span> zone</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
