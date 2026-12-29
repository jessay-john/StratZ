import type { ComponentProps } from 'react';
import { cn } from '@/utils/cn';

export function Skeleton({ className, ...p }: ComponentProps<'div'>) {
  return <div className={cn('animate-pulse rounded-md bg-fg/10', className)} {...p} />;
}
