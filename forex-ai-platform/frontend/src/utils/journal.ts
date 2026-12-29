import type { OrderOut, PositionOut, SignalOut } from '@/types/api';
import { num } from './format';

export interface JournalTrade {
  id: string; pair: string; side: 'buy' | 'sell'; units: number | null; entry: number | null; exit: number | null;
  pnl: number | null; outcome: 'win' | 'loss' | 'breakeven' | 'open'; strategy: string | null;
  openedAt: string; closedAt: string | null; closeReason: string | null;
}

export function outcomeOf(p: PositionOut): JournalTrade['outcome'] {
  if (p.status === 'open') return 'open';
  const pnl = num(p.pnl);
  if (pnl === null) return 'open';
  return pnl > 0 ? 'win' : pnl < 0 ? 'loss' : 'breakeven';
}

/** Joins real paper positions with their orders and the signals that produced them. */
export function buildJournal(positions: PositionOut[], orders: OrderOut[], signals: SignalOut[], pairNames: Record<number, string>): JournalTrade[] {
  const orderById = new Map(orders.map((o) => [o.id, o]));
  const signalById = new Map(signals.map((s) => [s.id, s]));
  return positions.map((p) => {
    const order = p.order_id ? orderById.get(p.order_id) : undefined;
    const signal = order?.signal_id ? signalById.get(order.signal_id) : undefined;
    return {
      id: p.id,
      pair: p.pair ?? (p.pair_id !== undefined ? pairNames[p.pair_id] : undefined) ?? order?.pair ?? '—',
      side: p.side, units: num(p.units), entry: num(p.entry_price), exit: num(p.close_price), pnl: num(p.pnl),
      outcome: outcomeOf(p), strategy: signal?.strategy_id ?? null, openedAt: p.opened_at, closedAt: p.closed_at ?? null, closeReason: p.close_reason ?? null,
    };
  }).sort((a, b) => Date.parse(b.openedAt) - Date.parse(a.openedAt));
}

export interface JournalFilters { from?: string; to?: string; pair?: string; outcome?: JournalTrade['outcome'] | 'all' }
export function filterJournal(trades: JournalTrade[], f: JournalFilters): JournalTrade[] {
  const from = f.from ? Date.parse(`${f.from}T00:00:00Z`) : null;
  const to = f.to ? Date.parse(`${f.to}T23:59:59Z`) : null;
  return trades.filter((t) => {
    const ts = Date.parse(t.openedAt);
    if (from !== null && ts < from) return false;
    if (to !== null && ts > to) return false;
    if (f.pair && f.pair !== 'all' && t.pair !== f.pair) return false;
    if (f.outcome && f.outcome !== 'all' && t.outcome !== f.outcome) return false;
    return true;
  });
}

export interface JournalStats {
  closed: number; wins: number; losses: number; winRate: number | null; totalPnl: number; avgWin: number | null; avgLoss: number | null;
  byPair: Array<{ pair: string; trades: number; pnl: number; winRate: number }>;
  byCloseReason: Record<string, number>;
}
/** Statistics computed from real closed trades. These are not AI insights. */
export function computeJournalStats(trades: JournalTrade[]): JournalStats {
  const closed = trades.filter((t) => t.outcome !== 'open');
  const wins = closed.filter((t) => t.outcome === 'win');
  const losses = closed.filter((t) => t.outcome === 'loss');
  const sum = (xs: JournalTrade[]) => xs.reduce((a, t) => a + (t.pnl ?? 0), 0);
  const pairs = new Map<string, JournalTrade[]>();
  closed.forEach((t) => pairs.set(t.pair, [...(pairs.get(t.pair) ?? []), t]));
  const byCloseReason: Record<string, number> = {};
  closed.forEach((t) => { const k = t.closeReason ?? 'unknown'; byCloseReason[k] = (byCloseReason[k] ?? 0) + 1; });
  return {
    closed: closed.length, wins: wins.length, losses: losses.length,
    winRate: closed.length ? (wins.length / closed.length) * 100 : null,
    totalPnl: sum(closed),
    avgWin: wins.length ? sum(wins) / wins.length : null,
    avgLoss: losses.length ? sum(losses) / losses.length : null,
    byPair: [...pairs.entries()].map(([pair, ts]) => ({ pair, trades: ts.length, pnl: sum(ts), winRate: (ts.filter((t) => t.outcome === 'win').length / ts.length) * 100 })).sort((a, b) => b.pnl - a.pnl),
    byCloseReason,
  };
}
