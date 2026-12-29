import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { SmcAnalysis } from '@/types/api';
import { formatDateTime } from '@/utils/format';
import { isBuySide } from '@/utils/smcOverlays';

const Empty = ({ what }: { what: string }) => <p className="text-xs text-muted">No {what} in the backend result.</p>;

export function SmcLevelsPanel({ smc, decimals }: { smc: SmcAnalysis; decimals: number }) {
  const f = (v: number) => v.toFixed(decimals);
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>Order blocks</CardTitle><Badge>{smc.order_blocks.length}</Badge></CardHeader>
        <CardContent>
          {smc.order_blocks.length === 0 ? <Empty what="order blocks" /> : (
            <ul className="space-y-1 text-xs">
              {smc.order_blocks.map((b, i) => (
                <li key={i} className="flex items-center justify-between gap-2">
                  <Badge tone={b.direction === 'bullish' ? 'bull' : 'bear'}>{b.direction}</Badge>
                  <span className="num">{f(b.zone_low)} – {f(b.zone_high)}</span>
                  <span className="text-muted">{b.mitigated ? 'mitigated' : `strength ${(b.strength * 100).toFixed(0)}%`}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Fair value gaps</CardTitle><Badge>{smc.fair_value_gaps.length}</Badge></CardHeader>
        <CardContent>
          {smc.fair_value_gaps.length === 0 ? <Empty what="fair value gaps" /> : (
            <ul className="space-y-1 text-xs">
              {smc.fair_value_gaps.map((g, i) => (
                <li key={i} className="flex items-center justify-between gap-2"><Badge tone={g.direction === 'bullish' ? 'bull' : 'bear'}>{g.direction}</Badge><span className="num">{f(g.gap_low)} – {f(g.gap_high)}</span><span className="text-muted">{(g.filled_pct * 100).toFixed(0)}% filled</span></li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Liquidity</CardTitle><Badge>{smc.liquidity_pools.length}</Badge></CardHeader>
        <CardContent>
          {smc.liquidity_pools.length === 0 ? <Empty what="liquidity pools" /> : (
            <ul className="space-y-1 text-xs">
              {smc.liquidity_pools.map((p, i) => (
                <li key={i} className="flex items-center justify-between gap-2">
                  <Badge tone={isBuySide(p.kind) ? 'warn' : 'accent'}>{isBuySide(p.kind) ? 'Buy-side' : 'Sell-side'}</Badge>
                  <span className="num">{f(p.level)}</span>
                  <span className="text-muted">{p.kind.replace(/_/g, ' ')} ×{p.touches}</span>
                  <span>{p.swept ? <Badge tone="warn" title={formatDateTime(p.swept_at)}>swept</Badge> : <Badge>open</Badge>}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Structure events (BOS / CHoCH)</CardTitle><Badge>{smc.structure_events.length}</Badge></CardHeader>
        <CardContent>
          {smc.structure_events.length === 0 ? <Empty what="structure events" /> : (
            <ul className="space-y-1 text-xs">
              {[...smc.structure_events].reverse().map((e, i) => (
                <li key={i} className="flex items-center justify-between gap-2"><Badge tone={e.direction === 'bullish' ? 'bull' : 'bear'}>{e.kind === 'BOS' ? 'BOS' : 'CHoCH'} {e.direction}</Badge><span className="num">{f(e.level)}</span><span className="text-muted">{formatDateTime(e.confirmed_at)}</span></li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Premium / discount</CardTitle></CardHeader>
        <CardContent className="text-xs">
          {smc.premium_discount ? (
            <dl className="grid grid-cols-2 gap-1">
              <dt className="text-muted">Range high (premium)</dt><dd className="num">{f(smc.premium_discount.range_high)}</dd>
              <dt className="text-muted">Equilibrium</dt><dd className="num">{f(smc.premium_discount.equilibrium)}</dd>
              <dt className="text-muted">Range low (discount)</dt><dd className="num">{f(smc.premium_discount.range_low)}</dd>
              <dt className="text-muted">Last close in</dt><dd>{smc.premium_discount.zone_of_last_close}</dd>
            </dl>
          ) : <Empty what="premium/discount range" />}
        </CardContent>
      </Card>
    </div>
  );
}
