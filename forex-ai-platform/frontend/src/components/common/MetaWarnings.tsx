import { AlertTriangle } from 'lucide-react';
import type { Meta } from '@/types/api';

export function MetaWarnings({ meta }: { meta?: Meta }) {
  const w = meta?.warnings;
  if (!w?.length) return null;
  return (
    <div className="mb-2 space-y-1">
      {w.map((x) => (
        <p key={x.code} className="flex items-center gap-2 text-xs text-warn"><AlertTriangle className="h-3.5 w-3.5" />{x.code}: {x.message}</p>
      ))}
    </div>
  );
}
