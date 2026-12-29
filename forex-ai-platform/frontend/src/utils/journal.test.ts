import { describe, expect, it } from 'vitest';
import type { OrderOut, PositionOut, SignalOut } from '@/types/api';
import { buildJournal, computeJournalStats, filterJournal } from './journal';

const pos = (id: string, over: Partial<PositionOut>): PositionOut => ({ id, order_id: `o-${id}`, pair_id: 1, side: 'buy', units: '1000', entry_price: '1.1', stop_loss: '1.09', status: 'closed', opened_at: '2026-01-02T10:00:00Z', closed_at: '2026-01-02T12:00:00Z', close_price: '1.11', pnl: '10', close_reason: 'tp', ...over });
const orders: OrderOut[] = [{ id: 'o-a', signal_id: 's1', side: 'buy', order_type: 'market', units: 1000, status: 'filled', created_at: '' }];
const signals = [{ id: 's1', strategy_id: 'smc_confluence' }] as unknown as SignalOut[];

describe('journal', () => {
  const trades = buildJournal([pos('a', {}), pos('b', { pnl: '-5', close_reason: 'sl', opened_at: '2026-01-03T10:00:00Z' }), pos('c', { status: 'open', pnl: null, closed_at: null, close_price: null, opened_at: '2026-01-04T10:00:00Z' })], orders, signals, { 1: 'EURUSD' });
  it('joins positions with orders and signals and sorts newest first', () => {
    expect(trades[0].id).toBe('c');
    expect(trades.find((t) => t.id === 'a')?.strategy).toBe('smc_confluence');
    expect(trades.find((t) => t.id === 'a')?.pair).toBe('EURUSD');
  });
  it('classifies outcomes from the stored P/L', () => {
    expect(trades.find((t) => t.id === 'a')?.outcome).toBe('win');
    expect(trades.find((t) => t.id === 'b')?.outcome).toBe('loss');
    expect(trades.find((t) => t.id === 'c')?.outcome).toBe('open');
  });
  it('filters by outcome, pair and date', () => {
    expect(filterJournal(trades, { outcome: 'win' })).toHaveLength(1);
    expect(filterJournal(trades, { pair: 'GBPUSD' })).toHaveLength(0);
    expect(filterJournal(trades, { from: '2026-01-03' })).toHaveLength(2);
    expect(filterJournal(trades, { to: '2026-01-02' })).toHaveLength(1);
  });
  it('computes statistics from closed trades only', () => {
    const s = computeJournalStats(trades);
    expect(s.closed).toBe(2);
    expect(s.winRate).toBe(50);
    expect(s.totalPnl).toBe(5);
    expect(s.avgWin).toBe(10);
    expect(s.avgLoss).toBe(-5);
    expect(s.byCloseReason).toEqual({ tp: 1, sl: 1 });
  });
  it('has no win rate without closed trades', () => {
    expect(computeJournalStats([]).winRate).toBeNull();
  });
});
