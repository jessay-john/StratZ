import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AnalysisScope = 'mtf' | 'smc' | 'signals';
interface AnalysisState {
  lastRun: Record<string, string>;    // key: scope:PAIR -> run id
  lastBacktest: string | null;
  setLastBacktest: (id: string | null) => void;
  setLastRun: (scope: AnalysisScope, pair: string, runId: string) => void;
  clearLastRun: (scope: AnalysisScope, pair: string) => void;
}
export const runKey = (scope: AnalysisScope, pair: string) => `${scope}:${pair}`;
export const useAnalysisStore = create<AnalysisState>()(
  persist(
    (set) => ({
      lastRun: {},
      lastBacktest: null,
      setLastBacktest: (id) => set({ lastBacktest: id }),
      setLastRun: (scope, pair, runId) => set((s) => ({ lastRun: { ...s.lastRun, [runKey(scope, pair)]: runId } })),
      clearLastRun: (scope, pair) => set((s) => { const next = { ...s.lastRun }; delete next[runKey(scope, pair)]; return { lastRun: next }; }),
    }),
    { name: 'forex-ai-runs' },
  ),
);
