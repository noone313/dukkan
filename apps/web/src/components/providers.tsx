'use client';
import { ThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';
import type { Locale } from '@dukkan/i18n';
import { ToastProvider } from '@dukkan/ui';
import { I18nProvider } from './i18n-provider';

export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <I18nProvider locale={locale}>
        <ToastProvider>{children}</ToastProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
