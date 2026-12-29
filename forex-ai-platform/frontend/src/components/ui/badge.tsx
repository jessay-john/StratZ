import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/utils/cn';

const badgeVariants = cva('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', {
  variants: {
    tone: {
      neutral: 'border-line bg-panel text-muted',
      accent: 'border-accent/40 bg-accent/15 text-accent',
      bull: 'border-bull/40 bg-bull/15 text-bull',
      bear: 'border-bear/40 bg-bear/15 text-bear',
      warn: 'border-warn/40 bg-warn/15 text-warn',
    },
  },
  defaultVariants: { tone: 'neutral' },
});
export interface BadgeProps extends ComponentProps<'span'>, VariantProps<typeof badgeVariants> {}
export function Badge({ className, tone, ...p }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...p} />;
}
