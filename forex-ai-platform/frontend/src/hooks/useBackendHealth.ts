import { useQuery } from '@tanstack/react-query';
import { systemService } from '@/services/systemService';

export type BackendState = 'checking' | 'up' | 'down';
export function useBackendHealth(): { state: BackendState; checkedAt: number } {
  const q = useQuery({
    queryKey: ['health', 'live'],
    queryFn: ({ signal }) => systemService.live(signal),
    refetchInterval: 15_000,
    retry: false,
    staleTime: 5_000,
  });
  const state: BackendState = q.isSuccess ? 'up' : q.isError ? 'down' : 'checking';
  return { state, checkedAt: Math.max(q.dataUpdatedAt, q.errorUpdatedAt) };
}
