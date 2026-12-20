import { createContext, useContext, type ReactNode } from 'react';
import type { Locale, StoreView } from '../types';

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
}

export function ThemeProvider({ store, locale, base, children, primaryColor, accentColor, radiusStyle, motionLevel, fontAr, fontEn }: ThemeProviderProps) {
  return (
    <ThemeContext.Provider value={{ store, locale, base, primaryColor: primaryColor ?? store.primaryColor, accentColor, radiusStyle, motionLevel, fontAr, fontEn }}>
      {children}
    </ThemeContext.Provider>
  );
}
