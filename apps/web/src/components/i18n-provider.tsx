'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Locale } from '@dukkan/i18n';
import { createTranslator, type Translator } from '@/lib/i18n';

const I18nContext = createContext<{ locale: Locale; t: Translator }>({
  locale: 'ar',
  t: (key) => key,
});

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => ({ locale, t: createTranslator(locale) }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
