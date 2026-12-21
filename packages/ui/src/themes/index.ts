import type { ThemeDefinition, ThemeStyle } from './types';
import gallery from './gallery';
import market from './market';
import journal from './journal';
import boutique from './boutique';
import street from './street';
import minimal from './minimal';
import food from './food';
import meridian from './meridian';
import souq from './souq';
import oasis from './oasis';
import bazaar from './bazaar';
import mono from './mono';
import bloom from './bloom';
import mall from './mall';
import { THEME_OPTION_SCHEMAS, type ThemeId } from '@dukkan/shared';
import { themeRegistry } from './registry';

export * from './types';
export * from './shared';
export * from './cart-drawer';
export { themeRegistry };
export { ThemeProvider, useTheme } from './shared/theme-context';
export { ThemeShell } from './shared/theme-shell';

// Back-compat aliases: the schemas live only in @dukkan/shared.
export {
  meridianThemeOptionsSchema as meridianAppearanceSchema,
  galleryThemeOptionsSchema as galleryAppearanceSchema,
  marketThemeOptionsSchema as marketAppearanceSchema,
  journalThemeOptionsSchema as journalAppearanceSchema,
  boutiqueThemeOptionsSchema as boutiqueAppearanceSchema,
  streetThemeOptionsSchema as streetAppearanceSchema,
  minimalThemeOptionsSchema as minimalAppearanceSchema,
  foodThemeOptionsSchema as foodAppearanceSchema,
  souqThemeOptionsSchema as souqAppearanceSchema,
  oasisThemeOptionsSchema as oasisAppearanceSchema,
  bazaarThemeOptionsSchema as bazaarAppearanceSchema,
  monoThemeOptionsSchema as monoAppearanceSchema,
  bloomThemeOptionsSchema as bloomAppearanceSchema,
  mallThemeOptionsSchema as mallAppearanceSchema,
} from '@dukkan/shared';

// Derived from the shared schema registry, not maintained by hand.
export const THEME_SCHEMAS = THEME_OPTION_SCHEMAS;

export const THEMES: Record<string, ThemeDefinition> = {
  meridian,
  gallery,
  market,
  journal,
  boutique,
  street,
  minimal,
  food,
  souq,
  oasis,
  bazaar,
  mono,
  bloom,
  mall,
};

// REVIEW-FIX: register all themes in themeRegistry so THEME_IDS matches registry
for (const [id, theme] of Object.entries(THEMES)) {
  themeRegistry.register(id, theme);
}

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

export function getTheme(id: string | null | undefined): ThemeDefinition {
  return (id && THEMES[id]) || meridian;
}

export const RADIUS_STYLES: Record<string, string> = {
  sharp: '2px',
  soft: '12px',
  round: '22px',
};

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance for a #rrggbb color. */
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

export function storeThemeStyle(
  theme: ThemeDefinition,
  overrides: { primaryColor?: string | null; accentColor?: string | null; radiusStyle?: string | null },
): ThemeStyle {
  const primary = overrides.primaryColor || theme.tokens.primary;
  const accent = overrides.accentColor || theme.tokens.accent;
  return {
    '--st-bg': theme.tokens.bg,
    '--st-card': theme.tokens.card,
    '--st-fg': theme.tokens.fg,
    '--st-muted': theme.tokens.muted,
    '--st-border': theme.tokens.border,
    '--st-primary': primary,
    '--st-primary-fg': contrastOn(primary),
    '--st-accent': accent,
    '--st-accent-fg': contrastOn(accent),
    '--st-radius': RADIUS_STYLES[overrides.radiusStyle ?? 'soft'] ?? RADIUS_STYLES.soft!,
    '--st-shadow': theme.tokens.shadow,
    '--st-band': theme.tokens.band ?? theme.tokens.card,
    backgroundColor: theme.tokens.bg,
    color: theme.tokens.fg,
  } as ThemeStyle;
}
