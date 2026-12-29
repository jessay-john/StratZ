import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Disclaimer } from '@/components/common/Disclaimer';
import { useLiveQuote } from '@/hooks/useMarketData';
import { useSettingsStore } from '@/store/settingsStore';
import type { PairOut } from '@/types/api';
import { formatMoney, formatNumber } from '@/utils/format';
import { displaySymbol } from '@/utils/pairs';
import { estimatePositionSize, riskReward } from '@/utils/trading';

export const estimatorSchema = z.object({
  symbol: z.string().min(1, 'Choose a pair'),
  balance: z.number({ invalid_type_error: 'Enter the account balance' }).positive('Must be positive'),
  riskPct: z.number({ invalid_type_error: 'Enter the risk %' }).positive('Must be positive').max(100, 'Max 100'),
  entry: z.number({ invalid_type_error: 'Enter the entry price' }).positive('Must be positive'),
  stop: z.number({ invalid_type_error: 'Enter the stop price' }).positive('Must be positive'),
  target: z.string().optional(),
});
type Values = z.infer<typeof estimatorSchema>;

export function PositionSizeEstimator({ pairs }: { pairs: PairOut[] }) {
  const provider = useSettingsStore((s) => s.provider);
  const defaultSymbol = useSettingsStore((s) => s.pair);
  const form = useForm<Values>({
    resolver: zodResolver(estimatorSchema), mode: 'onChange',
    defaultValues: { symbol: pairs.find((p) => p.symbol === defaultSymbol)?.symbol ?? pairs[0]?.symbol ?? '', balance: 10000, riskPct: 1, entry: undefined, stop: undefined, target: '' },
  });
  const { register, watch, setValue, formState: { errors } } = form;
  const v = watch();
  const pair = pairs.find((p) => p.symbol === v.symbol);
  const live = useLiveQuote(v.symbol || defaultSymbol, provider);
  const parsed = estimatorSchema.safeParse(v);
  const estimate = useMemo(() => {
    if (!parsed.success || !pair) return null;
    return estimatePositionSize({ balance: parsed.data.balance, riskPct: parsed.data.riskPct, entry: parsed.data.entry, stop: parsed.data.stop, pair });
  }, [parsed, pair]);
  const target = v.target ? Number(v.target) : NaN;
  const rr = parsed.success && Number.isFinite(target) ? riskReward(parsed.data.entry, parsed.data.stop, target) : null;

  return (
    <Card>
      <CardHeader><CardTitle>Position size estimator</CardTitle><Badge tone="warn">local estimate</Badge></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted">The backend has no standalone risk-assessment endpoint (POST /api/risk/assess is unresolved). This calculator is an estimate for a USD account; the authoritative size is the risk decision inside an analysis run.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="rs-pair">Currency pair</Label><Select id="rs-pair" {...register('symbol')}>{pairs.map((p) => <option key={p.symbol} value={p.symbol}>{displaySymbol(p.symbol)}</option>)}</Select></div>
          <div><Label htmlFor="rs-balance">Account balance (USD)</Label><Input id="rs-balance" type="number" step="any" {...register('balance', { valueAsNumber: true })} />{errors.balance && <p className="mt-1 text-xs text-bear">{errors.balance.message}</p>}</div>
          <div><Label htmlFor="rs-risk">Risk per trade (%)</Label><Input id="rs-risk" type="number" step="any" {...register('riskPct', { valueAsNumber: true })} />{errors.riskPct && <p className="mt-1 text-xs text-bear">{errors.riskPct.message}</p>}</div>
          <div>
            <Label htmlFor="rs-entry">Entry price</Label>
            <div className="flex gap-2"><Input id="rs-entry" type="number" step="any" {...register('entry', { valueAsNumber: true })} />
              <Button type="button" variant="outline" size="sm" disabled={!live.quote} onClick={() => live.quote && setValue('entry', Number(live.quote.mid.toFixed(pair?.price_decimals ?? 5)), { shouldValidate: true })} title="Fill from the live backend quote">Live</Button></div>
            {errors.entry && <p className="mt-1 text-xs text-bear">{errors.entry.message}</p>}
          </div>
          <div><Label htmlFor="rs-stop">Stop-loss price</Label><Input id="rs-stop" type="number" step="any" {...register('stop', { valueAsNumber: true })} />{errors.stop && <p className="mt-1 text-xs text-bear">{errors.stop.message}</p>}</div>
          <div><Label htmlFor="rs-target">Target price (optional)</Label><Input id="rs-target" type="number" step="any" {...register('target')} /></div>
        </div>
        {estimate && !estimate.ok && <p className="text-sm text-warn" role="status">{estimate.reason}</p>}
        {estimate?.ok && (
          <dl className="grid grid-cols-2 gap-3 rounded-md bg-panel p-3 text-sm sm:grid-cols-4" data-testid="size-result">
            <div><dt className="text-xs text-muted">Risk amount</dt><dd className="num">{formatMoney(estimate.value.riskAmount)}</dd></div>
            <div><dt className="text-xs text-muted">Stop distance</dt><dd className="num">{formatNumber(estimate.value.stopPips, 1)} pips</dd></div>
            <div><dt className="text-xs text-muted">Position size</dt><dd className="num">{formatNumber(estimate.value.units, 0)} units</dd></div>
            <div><dt className="text-xs text-muted">Lots</dt><dd className="num">{estimate.value.lots.toFixed(2)}</dd></div>
            <div><dt className="text-xs text-muted">Risk / reward</dt><dd className="num">{rr !== null ? `1 : ${rr.toFixed(2)}` : '—'}</dd></div>
            <div className="col-span-3 text-xs text-muted">{estimate.value.note} Rounded down to the 1,000-unit step.</div>
          </dl>
        )}
        <Disclaimer>Estimate only. Contract size, pip value and account currency must match your broker and the backend risk engine.</Disclaimer>
      </CardContent>
    </Card>
  );
}
