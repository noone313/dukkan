'use client';

import type { ReactNode } from 'react';
import { getTheme, storeThemeStyle } from '@dukkan/ui/themes';
import type { Locale, StoreCategoryNode, StorePageRef, StoreView } from '@dukkan/ui/themes';

interface StoreChromeProps {
  store: StoreView & { theme?: string | null };
  locale: Locale;
  base: string;
  categories: StoreCategoryNode[];
  pages: StorePageRef[];
  primaryColor: string;
  fonts: { ar: string; en: string };
  children: ReactNode;
}

export function StoreChrome({ store, locale, base, categories, pages, primaryColor, fonts, children }: StoreChromeProps) {
  const theme = getTheme(store.theme ?? 'minimal');
  const style = {
    ...storeThemeStyle(theme, { primaryColor }),
    '--font-ar': fonts.ar,
    '--font-en': fonts.en,
    '--font-theme-display': locale === 'ar' ? fonts.ar : fonts.en,
    fontFamily: `${locale === 'ar' ? fonts.ar : fonts.en}, ui-sans-serif, system-ui, sans-serif`,
  } as React.CSSProperties;

  return (
    <div className="storefront flex min-h-screen flex-col" style={style}>
      <theme.AnnouncementBar store={store} locale={locale} />
      <theme.Header store={store} locale={locale} base={base} categories={categories} />
      <main className="flex-1">{children}</main>
      <theme.Footer store={store} locale={locale} base={base} categories={categories} pages={pages} />
    </div>
  );
}
