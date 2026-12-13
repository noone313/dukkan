import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

const tones: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  paid: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  processing: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  shipped: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
  delivered: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  cancelled: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
  refunded: 'bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
  active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  draft: 'bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
  archived: 'bg-zinc-200 text-zinc-600 dark:bg-zinc-500/20 dark:text-zinc-300',
  suspended: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
  pending_approval: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  default: 'bg-secondary text-secondary-foreground',
};

export function Badge({
  tone = 'default',
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        tones[tone] ?? tones.default,
        className,
      )}
      {...props}
    />
  );
}
