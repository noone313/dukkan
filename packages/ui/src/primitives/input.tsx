'use client';

import { type ReactNode, forwardRef, type InputHTMLAttributes } from 'react';

export interface ThemeInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  error?: string;
  // FIX: bare mode renders only the <input> with caller className (no wrapper, height, border or focus ring)
  bare?: boolean;
}

export const ThemeInput = forwardRef<HTMLInputElement, ThemeInputProps>(({ label, error, bare = false, className, id, ...props }, ref) => {
  // FIX: bare mode skips the wrapper/label/error and default input styles; all styling comes from className
  if (bare) {
    return <input ref={ref} id={id} className={className} {...props} />;
  }
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-medium text-[var(--st-muted)]" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={`h-10 w-full rounded-[var(--st-radius)] border px-3 text-sm outline-none text-[var(--st-fg)] bg-[var(--st-card)] placeholder-[var(--st-muted)]/50 focus:border-[var(--st-primary)] focus:ring-1 focus:ring-[var(--st-primary)] ${error ? 'border-red-500' : 'border-[var(--st-border)]'} ${className ?? ''}`}
        {...props}
      />
      {error && <p className="text-[11px] text-red-500">{error}</p>}
    </div>
  );
});

ThemeInput.displayName = 'ThemeInput';
