import type { StoreView } from '../types';
import type { ThemeTokens } from '../types';

export interface AppearanceOverrides {
  primaryColor?: string | null;
  accentColor?: string | null;
  backgroundColor?: string | null;
  textColor?: string | null;
  radiusStyle?: string | null;
  motionLevel?: string | null;
  fontAr?: string | null;
  fontEn?: string | null;
}

/** Width-aware CSS logical property helpers for RTL/LTR safety. */
export const logical = {
  inlineStart: (v: string) => `inset-inline-start: ${v}`,
  inlineEnd: (v: string) => `inset-inline-end: ${v}`,
  marginInlineStart: (v: string) => `margin-inline-start: ${v}`,
  marginInlineEnd: (v: string) => `margin-inline-end: ${v}`,
  paddingInlineStart: (v: string) => `padding-inline-start: ${v}`,
  paddingInlineEnd: (v: string) => `padding-inline-end: ${v}`,
  blockStart: (v: string) => `inset-block-start: ${v}`,
  blockEnd: (v: string) => `inset-block-end: ${v}`,
} as const;

export function cssVars(theme: { tokens: ThemeTokens }, overrides: AppearanceOverrides): Record<string, string> {
  const primary = overrides.primaryColor ?? theme.tokens.primary;
  const accent = overrides.accentColor ?? theme.tokens.accent;
  return {
    '--st-bg': overrides.backgroundColor ?? theme.tokens.bg,
    '--st-card': overrides.backgroundColor ? 'color-mix(in srgb, var(--st-bg) 92%, white)' : theme.tokens.card,
    '--st-fg': overrides.textColor ?? theme.tokens.fg,
    '--st-muted': theme.tokens.muted,
    '--st-border': theme.tokens.border,
    '--st-primary': primary,
    '--st-primary-fg': contrastOn(primary),
    '--st-accent': accent,
    '--st-accent-fg': contrastOn(accent),
    '--st-radius': radiusValue(overrides.radiusStyle ?? 'soft'),
    '--st-shadow': theme.tokens.shadow,
    '--st-band': theme.tokens.band ?? theme.tokens.card,
  };
}

function radiusValue(style: string): string {
  const map: Record<string, string> = { none: '0px', sm: '6px', md: '12px', lg: '22px', sharp: '2px', soft: '12px', round: '22px' };
  return (map[style] ?? map.md) as string;
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 0;
  const n = parseInt(m[1]!, 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastOn(hex: string): string {
  const lum = luminance(hex);
  const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const dark = luminance('#171614');
  const light = luminance('#fbfaf7');
  return ratio(lum, dark) >= ratio(lum, light) ? '#171614' : '#fbfaf7';
}
