import { CheckCircle2, XCircle } from 'lucide-react';
import type { RiskCheck } from '@/types/api';

export function RiskChecksList({ checks }: { checks: RiskCheck[] }) {
  if (checks.length === 0) return <p className="text-xs text-muted">The backend returned no individual risk checks.</p>;
  return (
    <ul className="space-y-1 text-xs">
      {checks.map((c) => (
        <li key={c.name} className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">{c.passed ? <CheckCircle2 className="h-3.5 w-3.5 text-bull" /> : <XCircle className="h-3.5 w-3.5 text-bear" />}{c.name.replace(/_/g, ' ')}</span>
          <span className="num text-muted">{c.value ?? ''}{c.limit ? ` / limit ${c.limit}` : ''}</span>
        </li>
      ))}
    </ul>
  );
}
