import { describe, expect, it } from 'vitest';
import { THEMES, THEME_IDS, THEME_SCHEMAS, boutiqueAppearanceSchema, contrastOn, galleryAppearanceSchema, getTheme, journalAppearanceSchema, luminance, marketAppearanceSchema, meridianAppearanceSchema, storeThemeStyle, themeRegistry } from './index';

describe('theme registry', () => {
  it('registers exactly the five bespoke templates', () => {
    expect(THEME_IDS.sort()).toEqual(['boutique', 'gallery', 'journal', 'market', 'meridian']);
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

  it('falls back to Meridian for unknown ids', () => {
    expect(getTheme('nope').id).toBe('meridian');
    expect(getTheme(null).id).toBe('meridian');
  });

  it('gives each new template its own home and listing composition', () => {
    for (const id of ['gallery', 'market', 'journal', 'boutique']) {
      const theme = THEMES[id]!;
      expect(typeof theme.Home).toBe('function');
      expect(typeof theme.Listing).toBe('function');
    }
    expect(THEMES.gallery!.Home).not.toBe(THEMES.market!.Home);
    expect(THEMES.market!.Listing).not.toBe(THEMES.journal!.Listing);
    expect(THEMES.meridian!.Home).toBeUndefined();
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
    const style = storeThemeStyle(THEMES.meridian!, { primaryColor: '#123456', accentColor: '#abcdef', radiusStyle: 'round' });
    expect(style['--st-primary']).toBe('#123456');
    expect(style['--st-accent']).toBe('#abcdef');
    expect(style['--st-radius']).toBe('22px');
  });

  // REVIEW-FIX: verify THEME_IDS matches themeRegistry
  it('THEME_IDS matches registry', () => {
    expect(new Set(THEME_IDS)).toEqual(new Set(themeRegistry.ids()));
  });

  // FIX: gallery/market option schemas are wired through the UI registry with defaults
  it('validates gallery and market themeOptions with defaults', () => {
    expect(THEME_SCHEMAS.gallery).toBe(galleryAppearanceSchema);
    expect(THEME_SCHEMAS.market).toBe(marketAppearanceSchema);
    expect(galleryAppearanceSchema.parse({})).toEqual({ gridMode: 'uniform', imageRatio: '4:5', priceVisibility: 'always' });
    expect(galleryAppearanceSchema.safeParse({ gridMode: 'evil' }).success).toBe(false);
    expect(marketAppearanceSchema.parse({})).toEqual({ gridDensity: 'comfortable', showSidebar: true, showDiscountBadge: true });
    expect(marketAppearanceSchema.safeParse({ gridDensity: 'evil' }).success).toBe(false);
  });

  // FIX: journal and boutique option schemas are wired through the UI registry with defaults
  it('validates journal and boutique themeOptions with defaults', () => {
    expect(THEME_SCHEMAS.journal).toBe(journalAppearanceSchema);
    expect(THEME_SCHEMAS.boutique).toBe(boutiqueAppearanceSchema);
    expect(journalAppearanceSchema.parse({})).toEqual({ layoutStyle: 'editorial', showAuthorByline: false, featuredHero: 'on' });
    expect(journalAppearanceSchema.safeParse({ layoutStyle: 'evil' }).success).toBe(false);
    expect(boutiqueAppearanceSchema.parse({})).toEqual({ heroStyle: 'fullscreen', cardHover: 'zoom', showQuickAdd: true });
    expect(boutiqueAppearanceSchema.safeParse({ heroStyle: 'evil' }).success).toBe(false);
  });

  // FIX: verify meridianAppearanceSchema validates and rejects invalid productView
  it('validates meridian themeOptions and rejects invalid productView', () => {
    expect(meridianAppearanceSchema.parse({ productView: 'full', showFilters: false, showReviews: true })).toEqual({
      productView: 'full',
      showFilters: false,
      showReviews: true,
    });
    expect(meridianAppearanceSchema.safeParse({ productView: 'invalid' }).success).toBe(false);
    expect(meridianAppearanceSchema.safeParse({ productView: 'evil' }).success).toBe(false);
  });
});
