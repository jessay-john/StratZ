import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/tests/utils';
import type { AnalysisResult } from '@/types/api';
import { SignalResultCard, signalRiskReward } from './SignalResultCard';

// Test fixtures shaped like the backend AnalysisResult (spec 7.2).
const base: AnalysisResult = { run_id: 'r', pair: 'EURUSD', as_of: '2026-01-01T10:00:00Z', outcome: 'no_trade', idea: { direction: 'none', strategy_id: 's', strategy_version: '1', take_profits: [], confidence: 0, evidence_refs: [], no_trade_reason: 'No liquidity sweep' }, risk: null, review: null, mtf: null, smc: null, warnings: [], degraded: false, graph_version: 'g' };
const signal: AnalysisResult = {
  ...base, outcome: 'signal',
  idea: { direction: 'long', strategy_id: 'smc_confluence', strategy_version: '1', entry_type: 'limit', entry: '1.10000', stop_loss: '1.09500', take_profits: [{ price: '1.11000', fraction: '1' }], confidence: 0.72, valid_until: '2026-01-01T11:00:00Z', evidence_refs: ['htf_bias'] },
  risk: { approved: true, position_units: '20000', risk_reward: null, checks: [{ name: 'min_risk_reward', passed: true, value: '2.0', limit: '1.5' }], rejection_reasons: [] },
  review: { verdict: 'consistent', concerns: [], narrative: 'Bullish bias on 4H.' },
  mtf: { biases: { '4h': { timeframe: '4h', trend: 'bullish', structure: 'HH_HL', ema_slope_atr: 0.1, atr: 0.002, last_close: 1.1, candle_open: '2026-01-01T08:00:00Z' } }, htf_bias: 'bullish', alignment_score: 0.8 },
};

describe('SignalResultCard', () => {
  it('shows WAIT with the backend reason and no invented numbers', () => {
    renderWithProviders(<SignalResultCard result={base} decimals={5} />);
    expect(screen.getByText('WAIT')).toBeInTheDocument();
    expect(screen.getByText('No liquidity sweep')).toBeInTheDocument();
    expect(screen.queryByText(/1\.1/)).toBeNull();
  });
  it('shows BUY with entry, stop, target, computed risk/reward and the backend narrative', () => {
    renderWithProviders(<SignalResultCard result={signal} decimals={5} />);
    expect(screen.getByText('BUY')).toBeInTheDocument();
    expect(screen.getByText('1.10000')).toBeInTheDocument();
    expect(screen.getByText('1.09500')).toBeInTheDocument();
    expect(screen.getByText('1 : 2.00')).toBeInTheDocument();
    expect(screen.getByText('72%')).toBeInTheDocument();
    expect(screen.getByText('Bullish bias on 4H.')).toBeInTheDocument();
  });
  it('prefers the backend risk/reward over a local calculation', () => {
    expect(signalRiskReward({ ...signal, risk: { ...signal.risk!, risk_reward: '3.5' } })).toBe(3.5);
    expect(signalRiskReward(signal)).toBeCloseTo(2, 6);
  });
  it('lists the rejection reasons of a risk-rejected idea', () => {
    renderWithProviders(<SignalResultCard result={{ ...signal, outcome: 'risk_rejected', risk: { approved: false, checks: [], rejection_reasons: ['daily loss limit reached'] } }} decimals={5} />);
    expect(screen.getByText('daily loss limit reached')).toBeInTheDocument();
  });
});
