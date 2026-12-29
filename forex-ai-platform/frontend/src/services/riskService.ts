import type { OrderOut, PaperAccount, PositionOut, RiskLimitsOut } from '@/types/api';
import { get, post, put } from './api';

/**
 * UNRESOLVED: the master prompt names POST /api/risk/assess. The backend contract has no standalone assessment route;
 * risk is evaluated inside an analysis run (result.risk) and limits are read and written at /api/risk/limits.
 */
export const riskService = {
  limits: (accountId?: string, signal?: AbortSignal) => get<RiskLimitsOut>('/api/risk/limits', { account_id: accountId }, { signal }),
  updateLimits: (accountId: string | undefined, body: Partial<RiskLimitsOut>) => put<RiskLimitsOut>(`/api/risk/limits${accountId ? `?account_id=${encodeURIComponent(accountId)}` : ''}`, body),
  accounts: (signal?: AbortSignal) => get<PaperAccount[]>('/api/paper/accounts', undefined, { signal }),
  createAccount: (body: { name: string; initial_balance: number }) => post<PaperAccount>('/api/paper/accounts', body),
  positions: (accountId: string, signal?: AbortSignal) => get<PositionOut[]>(`/api/paper/accounts/${encodeURIComponent(accountId)}/positions`, undefined, { signal }),
  orders: (accountId: string, signal?: AbortSignal) => get<OrderOut[]>(`/api/paper/accounts/${encodeURIComponent(accountId)}/orders`, undefined, { signal }),
};
