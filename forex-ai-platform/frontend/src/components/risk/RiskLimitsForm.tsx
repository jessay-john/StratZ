import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { riskService } from '@/services/riskService';
import { useSettingsStore } from '@/store/settingsStore';
import { num } from '@/utils/format';

const schema = z.object({
  risk_per_trade_pct: z.number({ invalid_type_error: 'Required' }).positive().max(100),
  max_daily_loss_pct: z.number({ invalid_type_error: 'Required' }).positive().max(100),
  max_open_positions: z.number({ invalid_type_error: 'Required' }).int().min(1).max(100),
  max_usd_exposure_pct: z.number({ invalid_type_error: 'Required' }).positive().max(100),
  min_risk_reward: z.number({ invalid_type_error: 'Required' }).positive().max(20),
});
type Values = z.infer<typeof schema>;
const FIELDS: Array<[keyof Values, string]> = [
  ['risk_per_trade_pct', 'Risk per trade (%)'], ['max_daily_loss_pct', 'Max daily loss (%)'], ['max_open_positions', 'Max open positions'],
  ['max_usd_exposure_pct', 'Max net USD exposure (%)'], ['min_risk_reward', 'Minimum risk / reward'],
];

export function RiskLimitsForm() {
  const qc = useQueryClient();
  const accountId = useSettingsStore((s) => s.paperAccountId);
  const setAccountId = useSettingsStore((s) => s.setPaperAccountId);
  const accounts = useQuery({ queryKey: ['paper', 'accounts'], queryFn: ({ signal }) => riskService.accounts(signal), select: (r) => r.data, retry: false });
  const selected = accountId ?? accounts.data?.[0]?.id;
  const limits = useQuery({ queryKey: ['risk', 'limits', selected], enabled: !!selected, queryFn: ({ signal }) => riskService.limits(selected, signal), select: (r) => r.data, retry: false });
  const form = useForm<Values>({ resolver: zodResolver(schema), mode: 'onChange' });
  const { reset } = form;
  useEffect(() => {
    const l = limits.data;
    if (l) reset({ risk_per_trade_pct: num(l.risk_per_trade_pct) ?? 0, max_daily_loss_pct: num(l.max_daily_loss_pct) ?? 0, max_open_positions: l.max_open_positions, max_usd_exposure_pct: num(l.max_usd_exposure_pct) ?? 0, min_risk_reward: num(l.min_risk_reward) ?? 0 });
  }, [limits.data, reset]);
  const save = useMutation({
    mutationFn: (v: Values) => riskService.updateLimits(selected, v),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['risk', 'limits'] }),
  });

  return (
    <Card>
      <CardHeader><CardTitle>Backend risk limits</CardTitle><Badge>GET / PUT /api/risk/limits</Badge></CardHeader>
      <CardContent className="space-y-3">
        {accounts.isLoading && <Skeleton className="h-24 w-full" />}
        {accounts.isError && <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />}
        {accounts.isSuccess && accounts.data.length === 0 && <EmptyState title="No paper account" message="Limits are stored per paper account. Create one through the backend (paper trading, milestone MS-11)." />}
        {accounts.isSuccess && accounts.data.length > 0 && (
          <>
            <div className="max-w-xs"><Label htmlFor="acct">Paper account</Label>
              <Select id="acct" value={selected} onChange={(e) => setAccountId(e.target.value)}>{accounts.data.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></div>
            {limits.isLoading && <Skeleton className="h-24 w-full" />}
            {limits.isError && <ErrorState error={limits.error} onRetry={() => void limits.refetch()} />}
            {limits.isSuccess && (
              <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  {FIELDS.map(([name, label]) => (
                    <div key={name}><Label htmlFor={name}>{label}</Label><Input id={name} type="number" step="any" {...form.register(name, { valueAsNumber: true })} />{form.formState.errors[name] && <p className="mt-1 text-xs text-bear">{form.formState.errors[name]?.message}</p>}</div>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <Button type="submit" disabled={save.isPending || !form.formState.isValid}>{save.isPending ? 'Saving…' : 'Save limits'}</Button>
                  {save.isSuccess && <span className="text-xs text-bull">Saved</span>}
                </div>
                {save.isError && <ErrorState error={save.error} compact />}
                <p className="text-xs text-muted">Saving needs an API key with the admin scope. Changes are audited by the backend.</p>
              </form>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
