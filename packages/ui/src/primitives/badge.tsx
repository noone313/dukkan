'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';

export interface ThemeBadgeProps extends ButtonHTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
}

export const ThemeBadge = forwardRef<HTMLSpanElement, ThemeBadgeProps>(({ children, className, ...props }, ref) => {
  return (
    <span
      ref={ref}
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border border-transparent ${className ?? ''}`}
      {...props}
    >
      {children}
    </span>
  );
});

ThemeBadge.displayName = 'ThemeBadge';
