import { createContext, useContext, type ReactNode } from 'react';
import type { Locale, StoreView } from '../types';

export type Translator = (key: string, vars?: Record<string, string | number>) => string;

export interface ThemeContextValue {
  store: StoreView;
  locale: Locale;
  base: string;
  primaryColor: string;
  accentColor?: string | null;
  radiusStyle?: string | null;
  motionLevel?: string | null;
  fontAr?: string | null;
  fontEn?: string | null;
  t: Translator;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside a ThemeProvider');
  return ctx;
}

export interface ThemeProviderProps {
  store: StoreView;
  locale: Locale;
  base: string;
  children: ReactNode;
  primaryColor?: string;
  accentColor?: string | null;
  radiusStyle?: string | null;
  motionLevel?: string | null;
  fontAr?: string | null;
  fontEn?: string | null;
  t?: Translator;
}

export function ThemeProvider({
  store,
  locale,
  base,
  children,
  primaryColor,
  accentColor,
  radiusStyle,
  motionLevel,
  fontAr,
  fontEn,
  t,
}: ThemeProviderProps) {
  const fallbackT: Translator = (key) => key;
  return (
    <ThemeContext.Provider value={{ store, locale, base, primaryColor: primaryColor ?? store.primaryColor, accentColor, radiusStyle, motionLevel, fontAr, fontEn, t: t ?? fallbackT }}>
      {children}
    </ThemeContext.Provider>
  );
}
