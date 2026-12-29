import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Disclaimer } from '@/components/common/Disclaimer';
import type { Reading } from '@/utils/indicators';

export function summaryTally(readings: Reading[]): { bullish: number; bearish: number; neutral: number; label: string } {
  const bullish = readings.filter((r) => r.reading === 'bullish').length;
  const bearish = readings.filter((r) => r.reading === 'bearish').length;
  const neutral = readings.length - bullish - bearish;
  const label = bullish > bearish ? 'Indicators lean bullish' : bearish > bullish ? 'Indicators lean bearish' : 'Indicators are mixed';
  return { bullish, bearish, neutral, label };
}

export function TechnicalSummary({ readings }: { readings: Reading[] }) {
  const t = summaryTally(readings);
  return (
    <Card>
      <CardHeader><CardTitle>Technical summary</CardTitle><Badge tone={t.bullish > t.bearish ? 'bull' : t.bearish > t.bullish ? 'bear' : 'neutral'}>{t.label}</Badge></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted">{t.bullish} bullish · {t.bearish} bearish · {t.neutral} neutral. Computed in the browser from the candles returned by the backend.</p>
        <ul className="divide-y divide-line/60">
          {readings.map((r) => (
            <li key={r.name} className="flex items-center justify-between gap-2 py-2 text-sm">
              <span>{r.name}</span>
              <span className="flex items-center gap-2"><span className="text-xs text-muted">{r.detail}</span><Badge tone={r.reading === 'bullish' ? 'bull' : r.reading === 'bearish' ? 'bear' : 'neutral'}>{r.reading}</Badge></span>
            </li>
          ))}
        </ul>
        <Disclaimer>Descriptive readings of indicator state, not a recommendation to trade.</Disclaimer>
      </CardContent>
    </Card>
  );
}
