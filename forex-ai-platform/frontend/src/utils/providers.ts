import type { PairOut, ProviderName, ProviderOut, SyncLogOut } from '@/types/api';

export const PROVIDER_ORDER: ProviderName[] = ['dukascopy', 'twelve_data', 'alpha_vantage', 'oanda'];

export interface ProviderSummary {
  name: ProviderName;
  reported: boolean;              // the backend listed this provider
  info?: ProviderOut;
  lastSyncAt: string | null;
  recordsFetched: number;
  failedJobs: number;
  lastErrors: string[];
  availablePairs: string[];
  unavailablePairs: string[];
}

const ok = (l: SyncLogOut) => l.sync_status === 'success' || l.sync_status === 'partial';

/** Combines provider health, recent sync logs and pair support into what a provider card shows. All inputs are backend data. */
export function summarizeProvider(name: ProviderName, providers: ProviderOut[], logs: SyncLogOut[], pairs: PairOut[]): ProviderSummary {
  const info = providers.find((p) => p.name === name);
  const mine = logs.filter((l) => l.provider === name);
  const done = mine.filter((l) => ok(l) && l.completed_at).map((l) => l.completed_at as string).sort();
  const lastSyncAt = done.length ? done[done.length - 1] : info?.last_success_at ?? null;
  const errors: string[] = [];
  if (info?.last_error) errors.push(`${info.last_error.code} (${info.last_error.at})`);
  mine.filter((l) => l.sync_status === 'failed' && (l.error_code || l.error_message)).slice(0, 3).forEach((l) => errors.push(`${l.error_code ?? 'error'}: ${l.error_message ?? ''}`.trim()));
  const avail: string[] = []; const unavail: string[] = [];
  pairs.forEach((p) => {
    const s = p.providers.find((x) => x.provider === name);
    if (!s) return;
    (s.is_available ? avail : unavail).push(p.symbol);
  });
  return {
    name, reported: !!info, info, lastSyncAt,
    recordsFetched: mine.reduce((a, l) => a + (l.records_fetched ?? 0), 0),
    failedJobs: mine.filter((l) => l.sync_status === 'failed').length,
    lastErrors: errors, availablePairs: avail, unavailablePairs: unavail,
  };
}
