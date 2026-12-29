import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Play } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { ErrorState } from '@/components/common/ErrorState';
import { analysisService } from '@/services/analysisService';
import { useSettingsStore } from '@/store/settingsStore';
import type { PairOut, ProviderName, Timeframe } from '@/types/api';
import { toBacktestCreate, type BacktestFormValues } from '@/utils/backtest';
import { cn } from '@/utils/cn';
import { displaySymbol, providerLabel } from '@/utils/pairs';
import { TIMEFRAMES } from '@/utils/timeframes';
import { backtestSchema } from './backtestSchema';
import type { BacktestCreate } from '@/types/api';

const PROVIDERS: ProviderName[] = ['dukascopy', 'twelve_data', 'alpha_vantage', 'oanda'];
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

function Field({ label, error, children, id }: { label: string; error?: string; children: ReactNode; id: string }) {
  return <div><Label htmlFor={id}>{label}</Label>{children}{error && <p className="mt-1 text-xs text-bear">{error}</p>}</div>;
}

export function BacktestForm({ pairs, busy, onSubmit }: { pairs: PairOut[]; busy: boolean; onSubmit: (body: BacktestCreate) => void }) {
  const symbol = useSettingsStore((s) => s.pair);
  const provider = useSettingsStore((s) => s.provider);
  const strategies = useQuery({ queryKey: ['strategies'], queryFn: ({ signal }) => analysisService.strategies(signal), select: (r) => r.data, retry: false });
  const defaults = useMemo<BacktestFormValues>(() => {
    const end = new Date(); const start = new Date(); start.setUTCFullYear(end.getUTCFullYear() - 1);
    return {
      name: 'Backtest', strategy_id: '', strategy_params: '{}', pair: pairs.find((p) => p.symbol === symbol)?.symbol ?? pairs[0]?.symbol ?? '',
      provider: provider === 'auto' ? 'dukascopy' : provider, price_side: 'mid', timeframes: ['1h', '15m'], execution_timeframe: '15m',
      start: isoDay(start), end: isoDay(end), initial_balance: 10000, risk_per_trade_pct: 0.5,
      spread_model: 'fixed', fixed_spread_pips: 1, slippage_pips: 0.2, commission_per_100k_usd: 5, mode: 'single', holdout_fraction: 0.2, seed: 42,
      wf_scheme: 'rolling', wf_train_days: 180, wf_test_days: 30, wf_step_days: 30, wf_embargo_bars: 50, wf_objective: 'expectancy', wf_min_trades: 30, wf_param_grid: '{}',
    };
  }, [pairs, symbol, provider]);
  const form = useForm<BacktestFormValues>({ resolver: zodResolver(backtestSchema), defaultValues: defaults, mode: 'onSubmit' });
  const { register, watch, setValue, handleSubmit, formState: { errors } } = form;
  const mode = watch('mode');
  const timeframes = watch('timeframes');
  const spreadModel = watch('spread_model');
  const err = (k: keyof BacktestFormValues) => (errors[k] as { message?: string } | undefined)?.message;

  const toggleTf = (tf: Timeframe) => {
    const next = timeframes.includes(tf) ? timeframes.filter((x) => x !== tf) : [...timeframes, tf];
    setValue('timeframes', next, { shouldValidate: true });
  };
  const onStrategy = (id: string) => {
    const s = strategies.data?.find((x) => x.id === id);
    setValue('strategy_id', id, { shouldValidate: true });
    if (s) setValue('strategy_params', JSON.stringify(s.default_params ?? {}, null, 2));
  };

  return (
    <Card>
      <CardHeader><CardTitle>Run a backtest</CardTitle></CardHeader>
      <CardContent>
        {strategies.isError && <ErrorState error={strategies.error} onRetry={() => void strategies.refetch()} className="mb-3" />}
        <form onSubmit={handleSubmit((v) => onSubmit(toBacktestCreate(v)))} className="space-y-4" noValidate>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field id="bt-name" label="Name" error={err('name')}><Input id="bt-name" {...register('name')} /></Field>
            <Field id="bt-strategy" label="Strategy" error={err('strategy_id')}>
              <Select id="bt-strategy" value={watch('strategy_id')} onChange={(e) => onStrategy(e.target.value)} disabled={!strategies.data?.length}>
                <option value="">{strategies.isLoading ? 'Loading…' : 'Select…'}</option>
                {strategies.data?.map((s) => <option key={s.id} value={s.id}>{s.id} v{s.version}</option>)}
              </Select>
            </Field>
            <Field id="bt-pair" label="Currency pair" error={err('pair')}><Select id="bt-pair" {...register('pair')}>{pairs.map((p) => <option key={p.symbol} value={p.symbol}>{displaySymbol(p.symbol)}</option>)}</Select></Field>
            <Field id="bt-provider" label="Data provider (one per backtest)" error={err('provider')}><Select id="bt-provider" {...register('provider')}>{PROVIDERS.map((p) => <option key={p} value={p}>{providerLabel(p)}</option>)}</Select></Field>
            <Field id="bt-start" label="Start date (UTC)" error={err('start')}><Input id="bt-start" type="date" {...register('start')} /></Field>
            <Field id="bt-end" label="End date (UTC)" error={err('end')}><Input id="bt-end" type="date" {...register('end')} /></Field>
            <Field id="bt-exec" label="Execution timeframe" error={err('execution_timeframe')}><Select id="bt-exec" {...register('execution_timeframe')}>{TIMEFRAMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</Select></Field>
            <Field id="bt-side" label="Price side" error={err('price_side')}><Select id="bt-side" {...register('price_side')}><option value="mid">mid</option><option value="bid">bid</option><option value="ask">ask</option></Select></Field>
            <Field id="bt-balance" label="Initial capital (USD)" error={err('initial_balance')}><Input id="bt-balance" type="number" step="any" {...register('initial_balance', { valueAsNumber: true })} /></Field>
            <Field id="bt-risk" label="Risk per trade (%)" error={err('risk_per_trade_pct')}><Input id="bt-risk" type="number" step="any" {...register('risk_per_trade_pct', { valueAsNumber: true })} /></Field>
            <Field id="bt-holdout" label="Holdout fraction (reserved)" error={err('holdout_fraction')}><Input id="bt-holdout" type="number" step="0.05" {...register('holdout_fraction', { valueAsNumber: true })} /></Field>
            <Field id="bt-seed" label="Seed" error={err('seed')}><Input id="bt-seed" type="number" {...register('seed', { valueAsNumber: true })} /></Field>
          </div>

          <div>
            <Label>Timeframes used by the strategy</Label>
            <div className="flex flex-wrap gap-1">{TIMEFRAMES.map((t) => <button type="button" key={t.value} aria-pressed={timeframes.includes(t.value)} onClick={() => toggleTf(t.value)} className={cn('rounded px-2.5 py-1 text-xs font-medium', timeframes.includes(t.value) ? 'bg-accent text-white' : 'bg-panel text-muted hover:text-fg')}>{t.label}</button>)}</div>
            {err('timeframes') && <p className="mt-1 text-xs text-bear">{err('timeframes')}</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field id="bt-spread" label="Spread model" error={err('spread_model')}><Select id="bt-spread" {...register('spread_model')}><option value="fixed">fixed</option><option value="historical">historical (needs stored bid/ask)</option><option value="session">session</option></Select></Field>
            {spreadModel === 'fixed' && <Field id="bt-fspread" label="Fixed spread (pips)" error={err('fixed_spread_pips')}><Input id="bt-fspread" type="number" step="any" {...register('fixed_spread_pips', { valueAsNumber: true })} /></Field>}
            <Field id="bt-slip" label="Slippage (pips)" error={err('slippage_pips')}><Input id="bt-slip" type="number" step="any" {...register('slippage_pips', { valueAsNumber: true })} /></Field>
            <Field id="bt-comm" label="Commission (USD per 100k)" error={err('commission_per_100k_usd')}><Input id="bt-comm" type="number" step="any" {...register('commission_per_100k_usd', { valueAsNumber: true })} /></Field>
            <Field id="bt-mode" label="Mode" error={err('mode')}><Select id="bt-mode" {...register('mode')}><option value="single">single pass</option><option value="walk_forward">walk-forward</option></Select></Field>
          </div>

          <Field id="bt-params" label="Strategy parameters (JSON)" error={err('strategy_params')}><Textarea id="bt-params" rows={3} {...register('strategy_params')} /></Field>

          {mode === 'walk_forward' && (
            <div className="space-y-3 rounded-md border border-line p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Walk-forward settings</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Field id="wf-scheme" label="Scheme" error={err('wf_scheme')}><Select id="wf-scheme" {...register('wf_scheme')}><option value="rolling">rolling</option><option value="anchored">anchored</option></Select></Field>
                <Field id="wf-train" label="Train days" error={err('wf_train_days')}><Input id="wf-train" type="number" {...register('wf_train_days', { valueAsNumber: true })} /></Field>
                <Field id="wf-test" label="Test days" error={err('wf_test_days')}><Input id="wf-test" type="number" {...register('wf_test_days', { valueAsNumber: true })} /></Field>
                <Field id="wf-step" label="Step days" error={err('wf_step_days')}><Input id="wf-step" type="number" {...register('wf_step_days', { valueAsNumber: true })} /></Field>
                <Field id="wf-embargo" label="Embargo (bars)" error={err('wf_embargo_bars')}><Input id="wf-embargo" type="number" {...register('wf_embargo_bars', { valueAsNumber: true })} /></Field>
                <Field id="wf-objective" label="Objective" error={err('wf_objective')}><Select id="wf-objective" {...register('wf_objective')}><option value="expectancy">expectancy</option><option value="profit_factor">profit factor</option><option value="sharpe">sharpe</option></Select></Field>
                <Field id="wf-min" label="Min trades per fold" error={err('wf_min_trades')}><Input id="wf-min" type="number" {...register('wf_min_trades', { valueAsNumber: true })} /></Field>
              </div>
              <Field id="wf-grid" label="Parameter grid (JSON object of arrays)" error={err('wf_param_grid')}><Textarea id="wf-grid" rows={3} placeholder='{"ema_fast":[10,20]}' {...register('wf_param_grid')} /></Field>
            </div>
          )}

          <Button type="submit" disabled={busy || !strategies.data?.length}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}{busy ? 'Submitting…' : 'Run backtest'}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
