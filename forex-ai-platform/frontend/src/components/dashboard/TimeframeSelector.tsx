import { cn } from '@/utils/cn';
import type { Timeframe } from '@/types/api';
import { TIMEFRAMES } from '@/utils/timeframes';

export function TimeframeSelector({ value, onChange, options }: { value: Timeframe; onChange: (t: Timeframe) => void; options?: Timeframe[] }) {
  const list = options ? TIMEFRAMES.filter((t) => options.includes(t.value)) : TIMEFRAMES;
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-md bg-panel p-1" role="tablist" aria-label="Timeframe">
      {list.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn('rounded px-2.5 py-1 text-xs font-medium transition-colors', value === t.value ? 'bg-accent text-white' : 'text-muted hover:text-fg')}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
