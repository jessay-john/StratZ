import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/utils/cn';

export function StatCard({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'bull' | 'bear' | 'warn' }) {
  return (
    <Card className="p-3">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className={cn('num mt-1 text-lg font-semibold', tone === 'bull' && 'text-bull', tone === 'bear' && 'text-bear', tone === 'warn' && 'text-warn')}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </Card>
  );
}
