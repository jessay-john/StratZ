import type { ComponentProps } from 'react';
import { cn } from '@/utils/cn';

export function Card({ className, ...p }: ComponentProps<'div'>) {
  return <div className={cn('rounded-lg border border-line bg-card text-fg shadow-sm', className)} {...p} />;
}
export function CardHeader({ className, ...p }: ComponentProps<'div'>) {
  return <div className={cn('flex items-center justify-between gap-2 px-4 pt-4', className)} {...p} />;
}
export function CardTitle({ className, ...p }: ComponentProps<'h3'>) {
  return <h3 className={cn('text-sm font-semibold tracking-wide text-fg', className)} {...p} />;
}
export function CardContent({ className, ...p }: ComponentProps<'div'>) {
  return <div className={cn('p-4', className)} {...p} />;
}
