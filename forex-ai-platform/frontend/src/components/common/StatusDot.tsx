import { cn } from '@/utils/cn';

export type DotStatus = 'up' | 'down' | 'warn' | 'idle';
export function StatusDot({ status, className }: { status: DotStatus; className?: string }) {
  const color = status === 'up' ? 'bg-bull' : status === 'down' ? 'bg-bear' : status === 'warn' ? 'bg-warn' : 'bg-muted';
  return <span className={cn('inline-block h-2 w-2 rounded-full', color, status === 'up' && 'animate-pulse', className)} aria-hidden />;
}
