import { AlertTriangle, Info, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import { describeError } from '@/utils/errors';

export function ErrorState({ error, onRetry, compact, className }: { error: unknown; onRetry?: () => void; compact?: boolean; className?: string }) {
  const v = describeError(error);
  const Icon = v.tone === 'info' ? Info : AlertTriangle;
  const color = v.tone === 'error' ? 'text-bear border-bear/40' : v.tone === 'warning' ? 'text-warn border-warn/40' : 'text-accent border-accent/40';
  return (
    <div role="alert" className={cn('rounded-lg border bg-card/60 p-4', color, className)}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{v.title}</p>
          <p className={cn('mt-1 text-sm text-muted', compact && 'text-xs')}>{v.message}</p>
          {v.hint && <p className="mt-1 text-xs text-muted">{v.hint}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {v.action === 'settings' && <Button asChild size="sm" variant="outline"><Link to="/settings">Open Settings</Link></Button>}
            {v.action === 'providers' && <Button asChild size="sm" variant="outline"><Link to="/providers">Open Data Providers</Link></Button>}
            {onRetry && v.retryable && <Button size="sm" variant="secondary" onClick={onRetry}><RefreshCw className="h-3.5 w-3.5" />Retry</Button>}
          </div>
        </div>
      </div>
    </div>
  );
}
