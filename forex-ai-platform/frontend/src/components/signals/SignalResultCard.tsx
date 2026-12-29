import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DirectionBadge, TrendBadge } from '@/components/common/badges';
import { Disclaimer } from '@/components/common/Disclaimer';
import type { AnalysisResult } from '@/types/api';
import { directionLabel, formatDateTime, formatNumber, formatPrice, num } from '@/utils/format';
import { displaySymbol } from '@/utils/pairs';
import { riskReward } from '@/utils/trading';
import { timeframeLabel } from '@/utils/timeframes';
import { RiskChecksList } from './RiskChecksList';

export function signalRiskReward(result: AnalysisResult): number | null {
  const fromRisk = num(result.risk?.risk_reward);
  if (fromRisk !== null) return fromRisk;
  const e = num(result.idea?.entry); const s = num(result.idea?.stop_loss); const t = num(result.idea?.take_profits?.[0]?.price);
  return e !== null && s !== null && t !== null ? riskReward(e, s, t) : null;
}

export function SignalResultCard({ result, decimals }: { result: AnalysisResult; decimals: number }) {
  const idea = result.idea;
  const rr = signalRiskReward(result);
  const conf = num(idea?.confidence);
  const direction = idea?.direction ?? 'none';
  return (
    <Card data-testid="signal-card">
      <CardHeader className="flex-wrap">
        <div className="flex items-center gap-3">
          <CardTitle className="text-base">{displaySymbol(result.pair)}</CardTitle>
          <DirectionBadge direction={direction} />
          <Badge tone={result.outcome === 'signal' ? 'bull' : result.outcome === 'risk_rejected' ? 'bear' : 'warn'}>{result.outcome.replace('_', ' ')}</Badge>
          {result.degraded && <Badge tone="warn">degraded</Badge>}
        </div>
        <span className="text-xs text-muted">Generated for {formatDateTime(result.as_of)}</span>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="sr-only">Signal: {directionLabel(direction)}</p>
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-muted">Entry{idea?.entry_type ? ` (${idea.entry_type})` : ''}</dt><dd className="num">{formatPrice(idea?.entry, decimals)}</dd></div>
          <div><dt className="text-xs text-muted">Stop loss</dt><dd className="num text-bear">{formatPrice(idea?.stop_loss, decimals)}</dd></div>
          <div><dt className="text-xs text-muted">Take profit</dt><dd className="num text-bull">{idea?.take_profits?.length ? idea.take_profits.map((t, i) => <span key={i} className="block">{formatPrice(t.price, decimals)}{idea.take_profits.length > 1 ? ` (${((num(t.fraction) ?? 0) * 100).toFixed(0)}%)` : ''}</span>) : '—'}</dd></div>
          <div><dt className="text-xs text-muted">Risk / reward</dt><dd className="num">{rr !== null ? `1 : ${rr.toFixed(2)}` : '—'}</dd></div>
          <div><dt className="text-xs text-muted">Confidence</dt><dd className="num">{conf !== null && direction !== 'none' ? `${(conf * 100).toFixed(0)}%` : '—'}</dd></div>
          <div><dt className="text-xs text-muted">Valid until</dt><dd className="text-xs">{formatDateTime(idea?.valid_until)}</dd></div>
          <div><dt className="text-xs text-muted">Position size</dt><dd className="num">{result.risk?.position_units != null ? `${formatNumber(result.risk.position_units, 0)} units` : '—'}</dd></div>
          <div><dt className="text-xs text-muted">Strategy</dt><dd className="text-xs">{idea ? `${idea.strategy_id} v${idea.strategy_version}` : '—'}</dd></div>
        </dl>

        <section>
          <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Reasoning</h4>
          {idea?.no_trade_reason && <p className="text-sm">{idea.no_trade_reason}</p>}
          {result.risk && !result.risk.approved && result.risk.rejection_reasons.length > 0 && <ul className="list-disc pl-5 text-sm text-bear">{result.risk.rejection_reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
          {result.review?.narrative ? <p className="text-sm">{result.review.narrative}</p> : <p className="text-xs text-muted">No narrative was returned{result.review?.verdict === 'unavailable' ? ' (review unavailable)' : ''}.</p>}
          {result.review?.concerns?.length ? <ul className="mt-1 list-disc pl-5 text-xs text-warn">{result.review.concerns.map((c) => <li key={c}>{c}</li>)}</ul> : null}
          {idea && idea.evidence_refs.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{idea.evidence_refs.map((e) => <span key={e} className="rounded bg-panel px-2 py-0.5 text-xs text-muted">{e}</span>)}</div>}
        </section>

        {result.mtf && (
          <section>
            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Supporting timeframe evidence</h4>
            <div className="flex flex-wrap gap-2">
              {Object.values(result.mtf.biases).map((b) => b && (
                <span key={b.timeframe} className="flex items-center gap-1 rounded-md bg-panel px-2 py-1 text-xs"><span className="font-medium">{timeframeLabel(b.timeframe)}</span><TrendBadge trend={b.trend} /></span>
              ))}
              <span className="flex items-center gap-1 rounded-md bg-panel px-2 py-1 text-xs">HTF <TrendBadge trend={result.mtf.htf_bias} /> · alignment {(result.mtf.alignment_score * 100).toFixed(0)}%</span>
            </div>
          </section>
        )}

        {result.risk && (
          <section>
            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Risk checks <Badge tone={result.risk.approved ? 'bull' : 'bear'}>{result.risk.approved ? 'approved' : 'rejected'}</Badge></h4>
            <RiskChecksList checks={result.risk.checks} />
          </section>
        )}
        {result.warnings.length > 0 && <ul className="text-xs text-warn">{result.warnings.map((w) => <li key={w.code}>{w.code}: {w.message}</li>)}</ul>}
        <Disclaimer />
      </CardContent>
    </Card>
  );
}
