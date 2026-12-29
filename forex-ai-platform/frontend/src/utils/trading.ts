import type { PairOut } from '@/types/api';
import { num } from './format';

export interface SizeEstimate {
  riskAmount: number; stopPips: number; pipValuePerUnit: number; units: number; lots: number; note: string;
}
export type SizeResult = { ok: true; value: SizeEstimate } | { ok: false; reason: string };

/**
 * LOCAL ESTIMATE for a USD account (spec assumes USD). The authoritative sizing is the backend risk_agent result;
 * there is no standalone risk endpoint in the backend contract. Units are rounded down to the 1,000 unit step.
 */
export function estimatePositionSize(args: {
  balance: number; riskPct: number; entry: number; stop: number;
  pair: Pick<PairOut, 'base_currency' | 'quote_currency' | 'pip_size'>;
}): SizeResult {
  const { balance, riskPct, entry, stop, pair } = args;
  const pip = num(pair.pip_size);
  if (!pip || pip <= 0) return { ok: false, reason: 'Pip size unknown for this pair.' };
  if (!(balance > 0) || !(riskPct > 0) || !(entry > 0) || !(stop > 0)) return { ok: false, reason: 'Enter positive balance, risk, entry and stop.' };
  if (entry === stop) return { ok: false, reason: 'Entry and stop must differ.' };
  let pipValuePerUnit: number;
  let note: string;
  if (pair.quote_currency === 'USD') { pipValuePerUnit = pip; note = 'Quote currency is USD.'; }
  else if (pair.base_currency === 'USD') { pipValuePerUnit = pip / entry; note = 'Base currency is USD: pip value converted at the entry price.'; }
  else return { ok: false, reason: 'Cross pair: a conversion rate to USD is needed. Use the backend risk result.' };
  const riskAmount = balance * (riskPct / 100);
  const stopPips = Math.round((Math.abs(entry - stop) / pip) * 1e6) / 1e6; // strip floating-point noise
  const rawUnits = riskAmount / (stopPips * pipValuePerUnit);
  const units = Math.floor(rawUnits / 1000 + 1e-6) * 1000;
  return { ok: true, value: { riskAmount, stopPips, pipValuePerUnit, units, lots: units / 100000, note } };
}

export function riskReward(entry: number, stop: number, target: number): number | null {
  const risk = Math.abs(entry - stop);
  return risk > 0 ? Math.abs(target - entry) / risk : null;
}
