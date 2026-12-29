import type { CoverageOut, ProviderName, ProviderOut, QualityIssueOut, QualitySummary, SyncAccepted, SyncLogOut, SyncRequest } from '@/types/api';
import { get, post } from './api';

export const providerService = {
  list: (signal?: AbortSignal) => get<ProviderOut[]>('/api/providers', undefined, { signal }),
  sync: (provider: ProviderName, body: SyncRequest) => post<SyncAccepted>(`/api/data/sync/${provider}`, body),
  syncJob: (jobId: string, signal?: AbortSignal) => get<SyncLogOut[]>(`/api/data/sync/jobs/${encodeURIComponent(jobId)}`, undefined, { signal }),
  syncLogs: (params: { provider?: ProviderName; pair?: string; status?: string; data_type?: string; page?: number; page_size?: number } = {}, signal?: AbortSignal) =>
    get<SyncLogOut[]>('/api/data/sync/logs', params, { signal }),
  quality: (params: { provider?: ProviderName; pair?: string; severity?: string; issue_type?: string; resolved?: boolean; page?: number; page_size?: number } = {}, signal?: AbortSignal) =>
    get<QualityIssueOut[]>('/api/data/quality', params, { signal }),
  qualitySummary: (signal?: AbortSignal) => get<QualitySummary[]>('/api/data/quality/summary', undefined, { signal }),
  coverage: (params: { provider?: ProviderName; pair?: string } = {}, signal?: AbortSignal) => get<CoverageOut[]>('/api/data/coverage', params, { signal }),
};
