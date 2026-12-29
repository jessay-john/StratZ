import type { ComponentProps } from 'react';
import { cn } from '@/utils/cn';

export function Table({ className, ...p }: ComponentProps<'table'>) {
  return <div className="w-full overflow-x-auto"><table className={cn('w-full caption-bottom text-sm', className)} {...p} /></div>;
}
export const THead = (p: ComponentProps<'thead'>) => <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted" {...p} />;
export const TBody = (p: ComponentProps<'tbody'>) => <tbody {...p} />;
export const TR = ({ className, ...p }: ComponentProps<'tr'>) => <tr className={cn('border-b border-line/60 transition-colors hover:bg-fg/5', className)} {...p} />;
export const TH = ({ className, ...p }: ComponentProps<'th'>) => <th className={cn('h-9 px-3 font-medium', className)} {...p} />;
export const TD = ({ className, ...p }: ComponentProps<'td'>) => <td className={cn('px-3 py-2 align-middle', className)} {...p} />;
