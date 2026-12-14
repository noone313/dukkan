'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { getTheme, storeThemeStyle } from '@dukkan/ui/themes';
import { CartDrawer } from '@dukkan/ui/themes';
import type { Locale, StoreCategoryNode, StorePageRef, StoreView } from '@dukkan/ui/themes';

interface StoreChromeProps {
  store: StoreView;
  locale: Locale;
  base: string;
  categories: StoreCategoryNode[];
  pages: StorePageRef[];
  primaryColor: string;
  accentColor?: string | null;
  radiusStyle?: string;
  motionLevel?: string;
  fonts: { ar: string; en: string };
  children: ReactNode;
}

export function StoreChrome({
  store,
  locale,
  base,
  categories,
  pages,
  primaryColor,
  accentColor,
  radiusStyle,
  motionLevel,
  fonts,
  children,
}: StoreChromeProps) {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const theme = getTheme(store.theme);
  const display = locale === 'ar' ? theme.fonts.displayAr : theme.fonts.displayEn;
  const motion = motionLevel === 'off' || motionLevel === 'reduced' ? motionLevel : 'full';
  const style = {
    ...storeThemeStyle(theme, { primaryColor, accentColor, radiusStyle }),
    '--font-ar': fonts.ar,
    '--font-en': fonts.en,
    '--st-font-display': display,
    '--st-font-body': locale === 'ar' ? fonts.ar : fonts.en,
    fontFamily: `${locale === 'ar' ? fonts.ar : fonts.en}, ui-sans-serif, system-ui, sans-serif`,
  } as React.CSSProperties;

  return (
    <div
      className="storefront flex min-h-screen flex-col"
      data-theme={theme.id}
      data-motion={motion}
      data-hydrated={hydrated ? 'true' : undefined}
      data-scroll-behavior
      style={style}
    >
      <theme.AnnouncementBar store={store} locale={locale} />
      <theme.Header store={store} locale={locale} base={base} categories={categories} pages={pages} />
      <main className="flex-1">{children}</main>
      <theme.Footer store={store} locale={locale} base={base} categories={categories} pages={pages} />
      {theme.MobileNav ? <theme.MobileNav store={store} locale={locale} base={base} categories={categories} /> : null}
      <CartDrawer store={store} locale={locale} base={base} />
    </div>
  );
}
