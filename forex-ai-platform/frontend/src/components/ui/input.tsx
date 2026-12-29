import { forwardRef, type ComponentProps } from 'react';
import { cn } from '@/utils/cn';

const field = 'h-9 w-full rounded-md border border-line bg-panel px-3 text-sm text-fg placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50';

export const Input = forwardRef<HTMLInputElement, ComponentProps<'input'>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(field, className)} {...p} />;
});

export const Select = forwardRef<HTMLSelectElement, ComponentProps<'select'>>(function Select({ className, ...p }, ref) {
  return <select ref={ref} className={cn(field, 'pr-8', className)} {...p} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, ComponentProps<'textarea'>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(field, 'h-auto min-h-[80px] py-2 font-mono', className)} {...p} />;
});

export function Label({ className, ...p }: ComponentProps<'label'>) {
  return <label className={cn('mb-1 block text-xs font-medium text-muted', className)} {...p} />;
}
