import { Info } from 'lucide-react';

export function Disclaimer({ children }: { children?: string }) {
  return (
    <p className="flex items-start gap-2 text-xs text-muted">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      {children ?? 'Informational analysis only, not financial advice. The terminal never executes real trades.'}
    </p>
  );
}
