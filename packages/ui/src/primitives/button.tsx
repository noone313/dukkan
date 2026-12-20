'use client';

import { type ReactNode, forwardRef, type ButtonHTMLAttributes } from 'react';

export interface ThemeButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  // FIX: children optional so bare mode can render icon-only / self-closing buttons
  children?: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  // FIX: bare mode skips base/variant/size styles so the theme owns all styling via className
  bare?: boolean;
}

export const ThemeButton = forwardRef<HTMLButtonElement, ThemeButtonProps>(({ children, variant = 'primary', size = 'md', fullWidth, bare = false, className, disabled, ...props }, ref) => {
  const base = 'inline-flex items-center justify-center rounded-[var(--st-radius)] font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none';
  const variants: Record<string, string> = {
    primary: 'bg-[var(--st-primary)] text-[var(--st-primary-fg)] hover:opacity-90 active:scale-[0.98]',
    secondary: 'bg-[var(--st-band)] text-[var(--st-fg)] border border-[var(--st-border)] hover:bg-[var(--st-muted)]/20',
    ghost: 'bg-transparent text-[var(--st-fg)] hover:bg-[var(--st-muted)]/20',
    outline: 'bg-transparent text-[var(--st-fg)] border border-[var(--st-border)] hover:border-[var(--st-primary)] hover:text-[var(--st-primary)]',
  };
  const sizes: Record<string, string> = {
    sm: 'h-8 px-2.5 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-12 px-6 text-base',
  };
  // FIX: bare keeps only caller classes; adds no visual styles. disabled/props/ref still pass through.
  const merged = bare ? (className ?? '') : `${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className ?? ''}`;
  return (
    <button
      ref={ref}
      disabled={disabled}
      className={merged}
      {...props}
    >
      {children}
    </button>
  );
});

ThemeButton.displayName = 'ThemeButton';
