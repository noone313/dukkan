// FIX: adopted ThemeShell and ThemeProvider from @dukkan/ui/themes (Gap 2 Option A)
'use client';

import type { ReactNode } from 'react';
import { CartDrawer, ThemeProvider, ThemeShell, getTheme } from '@dukkan/ui/themes';
import type { Locale, StoreCategoryNode, StorePageRef, StoreView } from '@dukkan/ui/themes';
import { createStorefrontTranslator } from '@/lib/i18n';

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
  textOverrides?: Record<string, { ar?: string; en?: string }>;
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
  textOverrides,
  children,
}: StoreChromeProps) {
  const theme = getTheme(store.theme);
  const t = createStorefrontTranslator(locale, textOverrides);

  return (
    <ThemeProvider
      store={store}
      locale={locale}
      base={base}
      primaryColor={primaryColor}
      accentColor={accentColor}
      radiusStyle={radiusStyle}
      motionLevel={motionLevel}
      fontAr={fonts.ar}
      fontEn={fonts.en}
      t={t}
    >
      <ThemeShell
        store={store}
        locale={locale}
        base={base}
        categories={categories}
        pages={pages}
        primaryColor={primaryColor}
        accentColor={accentColor}
        radiusStyle={radiusStyle}
        motionLevel={motionLevel}
        fonts={fonts}
        displayFonts={{ ar: theme.fonts.displayAr, en: theme.fonts.displayEn }}
        tokens={theme.tokens}
        announcement={<theme.AnnouncementBar store={store} locale={locale} />}
        header={<theme.Header store={store} locale={locale} base={base} categories={categories} pages={pages} />}
        footer={<theme.Footer store={store} locale={locale} base={base} categories={categories} pages={pages} />}
        mobileNav={
          <>
            {theme.MobileNav ? <theme.MobileNav store={store} locale={locale} base={base} categories={categories} /> : null}
            <CartDrawer store={store} locale={locale} base={base} />
          </>
        }
      >
        {children}
      </ThemeShell>
    </ThemeProvider>
  );
}
