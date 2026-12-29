import type { BacktestCreate, BacktestFold, BacktestOut, BacktestTrade, EquityPoint } from '@/types/api';
import { del, get, post } from './api';

const id = (v: string) => encodeURIComponent(v);
export const backtestService = {
  create: (body: BacktestCreate) => post<{ backtest_id: string }>('/api/backtests', body),
  list: (params: { pair?: string; status?: string; strategy_id?: string; page?: number; page_size?: number } = {}, signal?: AbortSignal) =>
    get<BacktestOut[]>('/api/backtests', params, { signal }),
  get: (backtestId: string, signal?: AbortSignal) => get<BacktestOut>(`/api/backtests/${id(backtestId)}`, undefined, { signal }),
  trades: (backtestId: string, params: { page?: number; page_size?: number } = {}, signal?: AbortSignal) =>
    get<BacktestTrade[]>(`/api/backtests/${id(backtestId)}/trades`, params, { signal }),
  equity: (backtestId: string, signal?: AbortSignal) => get<EquityPoint[]>(`/api/backtests/${id(backtestId)}/equity`, undefined, { signal }),
  folds: (backtestId: string, signal?: AbortSignal) => get<BacktestFold[]>(`/api/backtests/${id(backtestId)}/folds`, undefined, { signal }),
  cancel: (backtestId: string) => post<unknown>(`/api/backtests/${id(backtestId)}/cancel`),
  remove: (backtestId: string) => del(`/api/backtests/${id(backtestId)}`),
};
