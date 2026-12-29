import { useBackendHealth } from '@/hooks/useBackendHealth';
import { useLiveStore } from '@/store/liveStore';
import { StatusDot, type DotStatus } from '@/components/common/StatusDot';

export function connectionView(backend: 'checking' | 'up' | 'down', ws: string, info?: string): { status: DotStatus; label: string; title: string } {
  if (backend === 'down') return { status: 'down', label: 'Backend offline', title: 'The API did not answer /api/health/live' };
  if (backend === 'checking') return { status: 'idle', label: 'Connecting…', title: 'Checking backend' };
  if (ws === 'open') return { status: 'up', label: 'Live · WebSocket', title: 'Streaming market data over WebSocket' };
  if (ws === 'connecting' || ws === 'reconnecting') return { status: 'warn', label: 'REST polling · reconnecting', title: 'WebSocket reconnecting; REST polling is active' };
  return { status: 'warn', label: 'REST polling', title: info ?? 'WebSocket not connected; quotes refresh by REST polling' };
}

export function ConnectionStatus() {
  const { state } = useBackendHealth();
  const ws = useLiveStore((s) => s.wsStatus);
  const info = useLiveStore((s) => s.wsInfo);
  const v = connectionView(state, ws, info);
  return (
    <div className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-xs" title={v.title} data-testid="connection-status">
      <StatusDot status={v.status} />
      <span>{v.label}</span>
    </div>
  );
}
