'use client';

import type { ReactNode } from 'react';

export interface SkeletonProps {
  className?: string;
  width?: string;
  height?: string;
}

export function Skeleton({ className, width = '100%', height = '1em' }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-[var(--st-radius)] bg-[var(--st-muted)]/20 ${className ?? ''}`}
      style={{ width, height }}
    />
  );
}
