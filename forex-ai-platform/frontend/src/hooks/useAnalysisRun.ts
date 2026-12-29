import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { analysisService } from '@/services/analysisService';
import { runKey, useAnalysisStore, type AnalysisScope } from '@/store/analysisStore';
import type { AnalysisRunCreate, RunStatus } from '@/types/api';
import { useChannel } from './useChannel';

export const isRunActive = (s?: RunStatus): boolean => s === 'queued' || s === 'running';
export const isRunFinished = (s?: RunStatus): boolean => s === 'succeeded' || s === 'degraded' || s === 'failed' || s === 'cancelled';

/** Start an analysis run for a pair, follow it (WebSocket events plus polling) and load its result. */
export function useAnalysisRun(scope: AnalysisScope, pair: string) {
  const queryClient = useQueryClient();
  const runId = useAnalysisStore((s) => s.lastRun[runKey(scope, pair)]);
  const setLastRun = useAnalysisStore((s) => s.setLastRun);
  const clearLastRun = useAnalysisStore((s) => s.clearLastRun);
  useChannel(runId ? `analysis:${runId}` : null);

  const run = useQuery({
    queryKey: ['analysis', 'run', runId],
    enabled: !!runId,
    queryFn: ({ signal }) => analysisService.getRun(runId as string, signal),
    refetchInterval: (q) => (isRunActive(q.state.data?.data.status) ? 1500 : false),
    retry: false,
  });
  const status = run.data?.data.status;
  const result = useQuery({
    queryKey: ['analysis', 'result', runId],
    enabled: !!runId && isRunFinished(status) && status !== 'cancelled',
    queryFn: ({ signal }) => analysisService.getResult(runId as string, signal),
    retry: false,
    select: (r) => r.data,
  });
  const start = useMutation({
    mutationFn: (body: AnalysisRunCreate) => analysisService.createRun(body),
    onSuccess: (res) => {
      setLastRun(scope, pair, res.data.run_id);
      void queryClient.invalidateQueries({ queryKey: ['analysis', 'run', res.data.run_id] });
    },
  });
  const cancel = useMutation({ mutationFn: () => analysisService.cancel(runId as string), onSuccess: () => void run.refetch() });
  return {
    runId, run: run.data?.data, runQuery: run, result: result.data, resultQuery: result, start, cancel,
    busy: start.isPending || isRunActive(status),
    clear: () => clearLastRun(scope, pair),
    select: (id: string) => setLastRun(scope, pair, id),
  };
}
