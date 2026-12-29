import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/input';
import { ErrorState } from '@/components/common/ErrorState';
import { providerService } from '@/services/providerService';
import type { PairOut, ProviderName, ProviderOut, SyncAccepted, SyncRequest, Timeframe } from '@/types/api';
import { cn } from '@/utils/cn';
import { displaySymbol, providerLabel } from '@/utils/pairs';
import { TIMEFRAMES } from '@/utils/timeframes';

export const syncSchema = z.object({
  pairs: z.array(z.string()).min(1, 'Select at least one pair'),
  data_types: z.array(z.enum(['historical', 'ticks', 'live'])).min(1, 'Select at least one data type'),
  timeframes: z.array(z.string()),
  mode: z.enum(['incremental', 'backfill']),
  start: z.string().optional(),
  end: z.string().optional(),
  allow_decompress: z.boolean(),
}).superRefine((v, ctx) => {
  if (v.data_types.includes('historical') && v.timeframes.length === 0) ctx.addIssue({ code: 'custom', path: ['timeframes'], message: 'Select at least one timeframe for historical data' });
  if (v.mode === 'backfill') {
    if (!v.start || !v.end) ctx.addIssue({ code: 'custom', path: ['start'], message: 'Backfill needs a start and an end date' });
    else if (v.end <= v.start) ctx.addIssue({ code: 'custom', path: ['end'], message: 'End must be after start' });
  }
});
type Values = z.infer<typeof syncSchema>;
const FINAL = new Set(['success', 'partial', 'failed', 'cancelled']);

export function SyncDialog({ provider, info, pairs }: { provider: ProviderName; info?: ProviderOut; pairs: PairOut[] }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [accepted, setAccepted] = useState<SyncAccepted | null>(null);
  const supported = (p: PairOut) => p.providers.some((x) => x.provider === provider && x.is_available);
  const usable = pairs.filter(supported);
  const caps = info?.capabilities;
  const tfOptions = TIMEFRAMES.filter((t) => !caps?.timeframes?.length || caps.timeframes.includes(t.value));
  const form = useForm<Values>({
    resolver: zodResolver(syncSchema),
    defaultValues: { pairs: usable.map((p) => p.symbol), data_types: ['historical'], timeframes: ['1h'], mode: 'incremental', start: '', end: '', allow_decompress: false },
  });
  const { watch, setValue, register, handleSubmit, formState: { errors } } = form;
  const v = watch();
  const togglePair = (item: string) => {
    const current = v.pairs;
    setValue('pairs', current.includes(item) ? current.filter((value) => value !== item) : [...current, item], { shouldValidate: true });
  };
  const toggleDataType = (item: Values['data_types'][number]) => {
    const current = v.data_types;
    setValue('data_types', current.includes(item) ? current.filter((value) => value !== item) : [...current, item], { shouldValidate: true });
  };
  const toggleTimeframe = (item: string) => {
    const current = v.timeframes;
    setValue('timeframes', current.includes(item) ? current.filter((value) => value !== item) : [...current, item], { shouldValidate: true });
  };
  const start = useMutation({
    mutationFn: (values: Values) => {
      const body: SyncRequest = {
        pairs: values.pairs, data_types: values.data_types, mode: values.mode, allow_decompress: values.allow_decompress || undefined,
        timeframes: values.data_types.includes('historical') ? (values.timeframes as Timeframe[]) : undefined,
        start: values.mode === 'backfill' && values.start ? `${values.start}T00:00:00Z` : undefined,
        end: values.mode === 'backfill' && values.end ? `${values.end}T00:00:00Z` : undefined,
      };
      return providerService.sync(provider, body);
    },
    onSuccess: (r) => { setAccepted(r.data); void qc.invalidateQueries({ queryKey: ['syncLogs'] }); },
  });
  const job = useQuery({
    queryKey: ['syncJob', accepted?.job_id], enabled: !!accepted?.job_id, retry: false,
    queryFn: ({ signal }) => providerService.syncJob(accepted?.job_id as string, signal),
    refetchInterval: (q) => { const rows = q.state.data?.data; return rows && rows.length > 0 && rows.every((r) => FINAL.has(r.sync_status)) ? false : 2000; },
  });
  const jobDone = job.data?.data.length ? job.data.data.every((r) => FINAL.has(r.sync_status)) : false;
  useEffect(() => {
    if (jobDone) void qc.invalidateQueries({ queryKey: ['providers'] });
  }, [jobDone, qc]);

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setAccepted(null); }}>
      <DialogTrigger asChild><Button size="sm" aria-label={`Synchronize ${providerLabel(provider)}`}><RefreshCw className="h-3.5 w-3.5" />Synchronize</Button></DialogTrigger>
      <DialogContent>
        <DialogTitle>Synchronize {providerLabel(provider)}</DialogTitle>
        <DialogDescription>Starts a backend job that fetches data from this provider. API keys stay on the backend.</DialogDescription>
        {!accepted ? (
          <form onSubmit={handleSubmit((values) => start.mutate(values))} className="mt-4 space-y-4" noValidate>
            <div>
              <Label>Pairs (only instruments this provider offers)</Label>
              <div className="flex flex-wrap gap-1">
                {pairs.map((p) => { const ok = supported(p); return (
                  <button type="button" key={p.symbol} disabled={!ok} aria-pressed={v.pairs.includes(p.symbol)} onClick={() => togglePair(p.symbol)} title={ok ? '' : 'Not available on this provider'}
                    className={cn('rounded px-2.5 py-1 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40', v.pairs.includes(p.symbol) ? 'bg-accent text-white' : 'bg-panel text-muted hover:text-fg')}>{displaySymbol(p.symbol)}</button>
                ); })}
              </div>
              {usable.length === 0 && <p className="mt-1 text-xs text-warn">The backend lists no available instruments for this provider. Run the instrument verification first (make verify-instruments).</p>}
              {errors.pairs && <p className="mt-1 text-xs text-bear">{errors.pairs.message}</p>}
            </div>
            <div>
              <Label>Data types</Label>
              <div className="flex flex-wrap gap-3 text-sm">
                {([['historical', caps?.historical], ['ticks', caps?.ticks], ['live', caps?.live]] as const).map(([t, supportedType]) => (
                  <label key={t} className={cn('flex items-center gap-1', supportedType === false && 'opacity-40')}><input type="checkbox" disabled={supportedType === false} checked={v.data_types.includes(t)} onChange={() => toggleDataType(t)} />{t}</label>
                ))}
              </div>
              {errors.data_types && <p className="mt-1 text-xs text-bear">{errors.data_types.message}</p>}
            </div>
            {v.data_types.includes('historical') && (
              <div>
                <Label>Timeframes</Label>
                <div className="flex flex-wrap gap-1">{tfOptions.map((t) => <button type="button" key={t.value} aria-pressed={v.timeframes.includes(t.value)} onClick={() => toggleTimeframe(t.value)} className={cn('rounded px-2.5 py-1 text-xs font-medium', v.timeframes.includes(t.value) ? 'bg-accent text-white' : 'bg-panel text-muted hover:text-fg')}>{t.label}</button>)}</div>
                {errors.timeframes && <p className="mt-1 text-xs text-bear">{errors.timeframes.message}</p>}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-3">
              <div><Label htmlFor="sync-mode">Mode</Label><Select id="sync-mode" {...register('mode')}><option value="incremental">incremental</option><option value="backfill">backfill</option></Select></div>
              {v.mode === 'backfill' && (<><div><Label htmlFor="sync-start">Start</Label><Input id="sync-start" type="date" {...register('start')} /></div><div><Label htmlFor="sync-end">End</Label><Input id="sync-end" type="date" {...register('end')} /></div></>)}
            </div>
            {(errors.start || errors.end) && <p className="text-xs text-bear">{errors.start?.message ?? errors.end?.message}</p>}
            {v.mode === 'backfill' && <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" {...register('allow_decompress')} />Allow the backend to decompress old chunks for the backfill</label>}
            {start.isError && <ErrorState error={start.error} compact />}
            <Button type="submit" disabled={start.isPending || usable.length === 0}>{start.isPending ? 'Starting…' : 'Start sync'}</Button>
          </form>
        ) : (
          <div className="mt-4 space-y-3 text-sm" data-testid="sync-result">
            <p>Job <span className="num">{accepted.job_id}</span> accepted: {accepted.accepted.length} task(s).</p>
            {accepted.skipped.length > 0 && <ul className="text-xs text-warn">{accepted.skipped.map((s) => <li key={s.pair}>{displaySymbol(s.pair)} skipped: {s.reason_code}</li>)}</ul>}
            {job.isError && <ErrorState error={job.error} compact onRetry={() => void job.refetch()} />}
            <ul className="space-y-1 text-xs">
              {job.data?.data.map((r) => <li key={r.id} className="flex items-center justify-between gap-2"><span>{r.currency_pair ? displaySymbol(r.currency_pair) : '—'} · {r.data_type}{r.timeframe ? ` · ${r.timeframe}` : ''}</span><span className="flex items-center gap-2"><span className="num text-muted">{r.records_fetched} fetched / {r.records_inserted} new</span><Badge tone={r.sync_status === 'success' ? 'bull' : r.sync_status === 'failed' ? 'bear' : r.sync_status === 'partial' ? 'warn' : 'accent'}>{r.sync_status}</Badge></span></li>)}
            </ul>
            {!jobDone && <p className="text-xs text-muted">Waiting for the job to finish…</p>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
