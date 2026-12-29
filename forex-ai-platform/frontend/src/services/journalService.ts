import type { OrderOut, SignalOut } from '@/types/api';
import { buildJournal, type JournalTrade } from '@/utils/journal';
import { analysisService } from './analysisService';
import { riskService } from './riskService';

export type { JournalTrade } from '@/utils/journal';

/**
 * UNRESOLVED: the master prompt names GET /api/journal/trades and GET /api/journal/insights. The backend contract has
 * neither. The journal is therefore built from real paper-trading records: positions, their orders and the signals that
 * produced them. AI insights have no backend source and are reported as unavailable, never invented.
 */
export const journalService = {
  async trades(accountId: string, pairNames: Record<number, string>, signal?: AbortSignal): Promise<JournalTrade[]> {
    const [positions, orders, signals] = await Promise.all([
      riskService.positions(accountId, signal),
      riskService.orders(accountId, signal).catch(() => ({ data: [] as OrderOut[], meta: {} })),
      analysisService.signals({ page_size: 200 }, signal).catch(() => ({ data: [] as SignalOut[], meta: {} })),
    ]);
    return buildJournal(positions.data, orders.data, signals.data, pairNames);
  },
};
