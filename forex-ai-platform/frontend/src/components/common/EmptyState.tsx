import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export function EmptyState({ title, message, action, icon, className }: { title: string; message?: string; action?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line px-6 py-10 text-center', className)}>
      <div className="text-muted">{icon ?? <Inbox className="h-8 w-8" />}</div>
      <p className="text-sm font-semibold">{title}</p>
      {message && <p className="max-w-md text-xs text-muted">{message}</p>}
      {action}
    </div>
  );
}
