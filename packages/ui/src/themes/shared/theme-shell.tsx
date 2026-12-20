'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { Locale, StoreCategoryNode, StorePageRef, StoreView, ThemeTokens } from '../types';
import { cssVars } from './css-vars';

export interface ThemeShellProps {
  store: StoreView;
  locale: Locale;
  base: string;
  // REVIEW-FIX: replaced `any[]` with proper StoreCategoryNode[] and StorePageRef[]
  categories: StoreCategoryNode[];
  pages: StorePageRef[];
  primaryColor: string;
  accentColor?: string | null;
  radiusStyle?: string | null;
  motionLevel?: string | null;
  fonts: { ar: string; en: string };
  displayFonts?: { ar: string; en: string };
  tokens?: ThemeTokens;
  children: ReactNode;
  announcement?: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  mobileNav?: ReactNode;
}

export function ThemeShell({
  store,
  locale,
  base: _base,
  categories: _categories,
  pages: _pages,
  primaryColor,
  accentColor,
  radiusStyle,
  motionLevel,
  fonts,
  displayFonts,
  tokens,
  children,
  announcement,
  header,
  footer,
  mobileNav,
}: ThemeShellProps) {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  const defaultTokens: ThemeTokens = tokens ?? {
    bg: '#ffffff',
    card: '#ffffff',
    fg: '#171614',
    muted: '#6b7280',
    border: '#e5e7eb',
    primary: store.primaryColor,
    primaryFg: '#ffffff',
    accent: store.accentColor ?? store.primaryColor,
    accentFg: '#ffffff',
    radius: '12px',
    shadow: 'none',
  };
  const display =
    locale === 'ar'
      ? (displayFonts?.ar ?? fonts.ar ?? 'var(--font-inter)')
      : (displayFonts?.en ?? fonts.en ?? 'var(--font-inter)');
  const style: React.CSSProperties & Record<string, string | undefined> = {
    // REVIEW-FIX: pass typed ThemeTokens instead of `store as any`
    ...cssVars({ tokens: defaultTokens }, { primaryColor, accentColor, radiusStyle }),
    '--font-ar': fonts.ar,
    '--font-en': fonts.en,
    '--st-font-display': display,
    '--st-font-body': locale === 'ar' ? fonts.ar : fonts.en,
    fontFamily: `${locale === 'ar' ? fonts.ar : fonts.en}, ui-sans-serif, system-ui, sans-serif`,
  };

  return (
    <div
      className="storefront flex min-h-screen flex-col"
      data-theme={store.theme ?? 'meridian'}
      data-motion={motionLevel === 'off' || motionLevel === 'reduced' ? motionLevel : 'full'}
      data-hydrated={hydrated ? 'true' : undefined}
      data-scroll-behavior
      style={style}
    >
      {announcement}
      {header}
      <main className="flex-1">{children}</main>
      {footer}
      {mobileNav}
    </div>
  );
}
