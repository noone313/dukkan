import { describe, expect, it } from 'vitest';
import { THEME_IDS as SHARED_THEME_IDS, THEME_OPTION_SCHEMAS } from '@dukkan/shared';
import { THEMES, THEME_IDS, THEME_SCHEMAS, boutiqueAppearanceSchema, contrastOn, foodAppearanceSchema, galleryAppearanceSchema, getTheme, journalAppearanceSchema, luminance, marketAppearanceSchema, meridianAppearanceSchema, minimalAppearanceSchema, oasisAppearanceSchema, bazaarAppearanceSchema, souqAppearanceSchema, monoAppearanceSchema, bloomAppearanceSchema, mallAppearanceSchema, storeThemeStyle, streetAppearanceSchema, themeRegistry } from './index';

describe('theme registry', () => {
  it('registers exactly the templates declared in @dukkan/shared', () => {
    // Fails if a theme is added to shared but missing from the UI registry (or the reverse).
    expect([...THEME_IDS].sort()).toEqual([...SHARED_THEME_IDS].sort());
    expect(Object.keys(THEMES).sort()).toEqual([...SHARED_THEME_IDS].sort());
    expect(Object.keys(THEME_SCHEMAS).sort()).toEqual([...SHARED_THEME_IDS].sort());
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

  it('does not keep hand-written option schema maps out of sync', () => {
    for (const id of SHARED_THEME_IDS) {
      expect(THEME_SCHEMAS[id]).toBe(THEME_OPTION_SCHEMAS[id]);
    }
  });

  it('falls back to Meridian for unknown ids', () => {
    expect(getTheme('nope').id).toBe('meridian');
    expect(getTheme(null).id).toBe('meridian');
  });

  it('gives each new template its own home and listing composition', () => {
    for (const id of ['gallery', 'market', 'journal', 'boutique', 'street', 'minimal', 'food', 'souq', 'oasis', 'bazaar', 'mono', 'bloom', 'mall']) {
      const theme = THEMES[id]!;
      expect(typeof theme.Home).toBe('function');
      expect(typeof theme.Listing).toBe('function');
    }
    expect(THEMES.gallery!.Home).not.toBe(THEMES.market!.Home);
    expect(THEMES.market!.Listing).not.toBe(THEMES.journal!.Listing);
    expect(THEMES.street!.Home).not.toBe(THEMES.minimal!.Home);
    expect(THEMES.street!.Listing).not.toBe(THEMES.minimal!.Listing);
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

  it('validates street and minimal themeOptions with defaults', () => {
    expect(THEME_SCHEMAS.street).toBe(streetAppearanceSchema);
    expect(THEME_SCHEMAS.minimal).toBe(minimalAppearanceSchema);
    expect(streetAppearanceSchema.parse({})).toEqual({ marquee: true, gridColumns: '3', badgeStyle: 'sticker' });
    expect(streetAppearanceSchema.safeParse({ badgeStyle: 'evil' }).success).toBe(false);
    expect(minimalAppearanceSchema.parse({})).toEqual({ gridColumns: '3', showSku: false, headerStyle: 'center' });
    expect(minimalAppearanceSchema.safeParse({ headerStyle: 'left' }).success).toBe(false);
  });

  it('validates food themeOptions with defaults', () => {
    expect(THEME_SCHEMAS.food).toBe(foodAppearanceSchema);
    expect(foodAppearanceSchema.parse({})).toEqual({ menuLayout: 'grid', showCategoryTabs: true, priceStyle: 'badge' });
    expect(foodAppearanceSchema.safeParse({ menuLayout: 'evil' }).success).toBe(false);
  });

  it('validates souq themeOptions with defaults', () => {
    expect(THEME_SCHEMAS.souq).toBe(souqAppearanceSchema);
    expect(souqAppearanceSchema.parse({})).toEqual({
      gridColumns: '4',
      showFilters: true,
      cardStyle: 'bordered',
      showDiscountBadge: true,
    });
    expect(souqAppearanceSchema.safeParse({ cardStyle: 'evil' }).success).toBe(false);
    const theme = THEMES.souq!;
    expect(theme.MobileNav).toBeTypeOf('function');
    expect(theme.tokens.primary).toBe('#b42318');
  });

  it('validates oasis themeOptions with defaults', () => {
    expect(THEME_SCHEMAS.oasis).toBe(oasisAppearanceSchema);
    expect(oasisAppearanceSchema.parse({})).toEqual({
      gridColumns: '4',
      gridStyle: 'table',
      heroLayout: 'overlay',
      showFilters: true,
    });
    expect(oasisAppearanceSchema.safeParse({ gridStyle: 'evil' }).success).toBe(false);
    expect(THEMES.oasis!.tokens.primary).toBe('#0f7a3d');
  });

  it('validates bazaar themeOptions with defaults', () => {
    expect(THEME_SCHEMAS.bazaar).toBe(bazaarAppearanceSchema);
    expect(bazaarAppearanceSchema.parse({})).toEqual({
      gridColumns: '4',
      showFilters: true,
      cardStyle: 'soft',
      headerTone: 'navy',
    });
    expect(bazaarAppearanceSchema.safeParse({ headerTone: 'dark' }).success).toBe(false);
    expect(THEMES.bazaar!.tokens.primary).toBe('#0f766e');
  });

  it('validates mono, bloom and mall themeOptions with defaults', () => {
    expect(THEME_SCHEMAS.mono).toBe(monoAppearanceSchema);
    expect(monoAppearanceSchema.parse({})).toEqual({ gridColumns: '3', imageRatio: '4:5', showPromoBar: true });
    expect(THEME_SCHEMAS.bloom).toBe(bloomAppearanceSchema);
    expect(bloomAppearanceSchema.parse({})).toEqual({ gridColumns: '3', heroMode: 'float', cardRound: 'round' });
    expect(THEME_SCHEMAS.mall).toBe(mallAppearanceSchema);
    expect(mallAppearanceSchema.parse({})).toEqual({ gridColumns: '4', showCategoryCircles: true, rowStyle: 'carousel' });
    expect(THEMES.mono!.tokens.primary).toBe('#111111');
    expect(THEMES.bloom!.tokens.primary).toBe('#7c3aed');
    expect(THEMES.mall!.tokens.primary).toBe('#1d4ed8');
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
