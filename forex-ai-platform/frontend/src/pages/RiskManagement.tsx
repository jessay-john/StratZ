import { PositionSizeEstimator } from '@/components/risk/PositionSizeEstimator';
import { ExposurePanel } from '@/components/risk/ExposurePanel';
import { RiskLimitsForm } from '@/components/risk/RiskLimitsForm';
import { RiskChecksList } from '@/components/signals/RiskChecksList';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAnalysisRun } from '@/hooks/useAnalysisRun';
import { useActiveSettings, usePairs } from '@/hooks/useMarketData';
import { formatNumber, formatPct, num } from '@/utils/format';
import { displaySymbol } from '@/utils/pairs';

export default function RiskManagement() {
  const { pair } = useActiveSettings();
  const pairs = usePairs();
  const ctrl = useAnalysisRun('signals', pair);
  const risk = ctrl.result?.risk;
  return (
    <div className="space-y-4">
      <PageHeader title="Risk Management" description="Backend risk limits, the risk decision of your latest analysis, and a local sizing estimate." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Latest backend risk decision · {displaySymbol(pair)}</CardTitle>{risk && <Badge tone={risk.approved ? 'bull' : 'bear'}>{risk.approved ? 'approved' : 'rejected'}</Badge>}</CardHeader>
          <CardContent className="space-y-3">
            {ctrl.resultQuery.isLoading && <Skeleton className="h-24 w-full" />}
            {ctrl.resultQuery.isError && <ErrorState error={ctrl.resultQuery.error} compact />}
            {!ctrl.runId && <EmptyState title="No analysis run yet" message="Run an analysis on the AI Trading Signals page. The backend evaluates risk inside the run; there is no separate assessment call." />}
            {ctrl.result && !risk && <p className="text-sm text-muted">This run ended before a risk decision was made (outcome: {ctrl.result.outcome}).</p>}
            {risk && (
              <>
                <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div><dt className="text-xs text-muted">Position size</dt><dd className="num">{risk.position_units != null ? `${formatNumber(risk.position_units, 0)} units` : '—'}</dd></div>
                  <div><dt className="text-xs text-muted">Risk amount</dt><dd className="num">{risk.risk_amount != null ? formatNumber(risk.risk_amount, 2) : '—'}</dd></div>
                  <div><dt className="text-xs text-muted">Risk %</dt><dd className="num">{num(risk.risk_pct) !== null ? formatPct(num(risk.risk_pct), 2).replace('+', '') : '—'}</dd></div>
                  <div><dt className="text-xs text-muted">Risk / reward</dt><dd className="num">{num(risk.risk_reward) !== null ? `1 : ${(num(risk.risk_reward) ?? 0).toFixed(2)}` : '—'}</dd></div>
                </dl>
                <RiskChecksList checks={risk.checks} />
                {risk.rejection_reasons.length > 0 && <ul className="list-disc pl-5 text-sm text-bear">{risk.rejection_reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
              </>
            )}
          </CardContent>
        </Card>
        <ExposurePanel />
      </div>
      <RiskLimitsForm />
      {pairs.isSuccess && pairs.data.length > 0 && <PositionSizeEstimator pairs={pairs.data} />}
      {pairs.isError && <ErrorState error={pairs.error} onRetry={() => void pairs.refetch()} />}
    </div>
  );
}
