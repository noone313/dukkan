import type { ThemeDefinition, ThemeStyle } from './types';
import minimal from './minimal';
import modern from './modern';
import luxury from './luxury';
import fresh from './fresh';

export * from './types';
export { money, pName, effectivePrice } from './shared';

export const THEMES: Record<string, ThemeDefinition> = {
  minimal,
  modern,
  luxury,
  fresh,
};

export function getTheme(id: string | null | undefined): ThemeDefinition {
  return (id && THEMES[id]) || minimal;
}

export function storeThemeStyle(theme: ThemeDefinition, overrides: { primaryColor?: string }): ThemeStyle {
  return {
    '--st-bg': theme.tokens.bg,
    '--st-fg': theme.tokens.fg,
    '--st-muted': theme.tokens.muted,
    '--st-card': theme.tokens.card,
    '--st-border': theme.tokens.border,
    '--st-primary': overrides.primaryColor || theme.tokens.primary,
    '--st-primary-fg': theme.tokens.primaryFg,
    '--st-accent': theme.tokens.accent,
    '--st-radius': theme.tokens.radius,
    backgroundColor: theme.tokens.bg,
    color: theme.tokens.fg,
  } as ThemeStyle;
}
