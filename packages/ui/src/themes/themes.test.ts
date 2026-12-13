import { describe, expect, it } from 'vitest';
import { THEMES, THEME_IDS, contrastOn, getTheme, luminance, storeThemeStyle } from './index';

describe('theme registry', () => {
  it('registers exactly the four bespoke themes', () => {
    expect(THEME_IDS.sort()).toEqual(['atelier', 'linen', 'meridian', 'obsidian']);
    for (const id of THEME_IDS) {
      const theme = THEMES[id]!;
      expect(theme.id).toBe(id);
      expect(theme.name.length).toBeGreaterThan(2);
      expect(theme.tagline.ar.length).toBeGreaterThan(3);
      expect(theme.tagline.en.length).toBeGreaterThan(3);
      expect(theme.palette.primary.length).toBeGreaterThanOrEqual(3);
      expect(theme.palette.accent.length).toBeGreaterThanOrEqual(3);
      expect(theme.fonts.ar.length).toBeGreaterThan(0);
      expect(theme.fonts.en.length).toBeGreaterThan(0);
      for (const component of ['AnnouncementBar', 'Header', 'Hero', 'CategoryStrip', 'ProductCard', 'ProductGridSection', 'ProductPage', 'Footer'] as const) {
        expect(typeof theme[component]).toBe('function');
      }
    }
  });

  it('falls back to Atelier for unknown ids', () => {
    expect(getTheme('nope').id).toBe('atelier');
    expect(getTheme(null).id).toBe('atelier');
  });

  it('keeps WCAG AA text contrast on every palette color', () => {
    const ratio = (a: string, b: string) => {
      const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
      return (l1 + 0.05) / (l2 + 0.05);
    };
    for (const id of THEME_IDS) {
      const theme = THEMES[id]!;
      for (const color of [theme.tokens.primary, ...theme.palette.primary, theme.tokens.accent, ...theme.palette.accent]) {
        expect(ratio(color, contrastOn(color))).toBeGreaterThanOrEqual(4.5);
      }
      expect(ratio(theme.tokens.bg, theme.tokens.fg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('applies overrides and radius styles', () => {
    const style = storeThemeStyle(THEMES.atelier!, { primaryColor: '#123456', accentColor: '#abcdef', radiusStyle: 'round' });
    expect(style['--st-primary']).toBe('#123456');
    expect(style['--st-accent']).toBe('#abcdef');
    expect(style['--st-radius']).toBe('22px');
  });
});
