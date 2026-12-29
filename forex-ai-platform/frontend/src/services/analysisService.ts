import type { AgentRunOut, AnalysisResult, AnalysisRunCreate, AnalysisRunOut, SignalOut, StrategyInfo } from '@/types/api';
import { get, post } from './api';

/**
 * The master prompt names POST /api/analysis/mtf, POST /api/analysis/smc and POST /api/agents/run. The backend contract
 * (spec 4.5) has ONE analysis run endpoint whose result carries the multi-timeframe bias, the SMC structures and the
 * trade idea. All three pages therefore use createRun / getResult. See docs/API_CONTRACT_MAPPING.md.
 */
export const analysisService = {
  createRun: (body: AnalysisRunCreate) => post<{ run_id: string; status: string }>('/api/analysis/runs', body),
  listRuns: (params: { pair?: string; status?: string; outcome?: string; page?: number; page_size?: number } = {}, signal?: AbortSignal) =>
    get<AnalysisRunOut[]>('/api/analysis/runs', params, { signal }),
  getRun: (id: string, signal?: AbortSignal) => get<AnalysisRunOut>(`/api/analysis/runs/${encodeURIComponent(id)}`, undefined, { signal }),
  getResult: (id: string, signal?: AbortSignal) => get<AnalysisResult>(`/api/analysis/runs/${encodeURIComponent(id)}/result`, undefined, { signal }),
  getTrace: (id: string, signal?: AbortSignal) => get<AgentRunOut[]>(`/api/analysis/runs/${encodeURIComponent(id)}/trace`, undefined, { signal }),
  cancel: (id: string) => post<unknown>(`/api/analysis/runs/${encodeURIComponent(id)}/cancel`),
  signals: (params: { pair?: string; status?: string; page?: number; page_size?: number } = {}, signal?: AbortSignal) =>
    get<SignalOut[]>('/api/signals', params, { signal }),
  decide: (id: string, body: { decision: 'approve' | 'reject'; note?: string; account_id?: string }) =>
    post<SignalOut>(`/api/signals/${encodeURIComponent(id)}/decision`, body),
  strategies: (signal?: AbortSignal) => get<StrategyInfo[]>('/api/strategies', undefined, { signal }),
};
