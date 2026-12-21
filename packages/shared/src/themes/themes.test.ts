import { describe, expect, it } from 'vitest';
import {
  THEME_IDS,
  THEME_OPTION_SCHEMAS,
  boutiqueThemeOptionsSchema,
  galleryThemeOptionsSchema,
  journalThemeOptionsSchema,
  marketThemeOptionsSchema,
  meridianThemeOptionsSchema,
  foodThemeOptionsSchema,
  souqThemeOptionsSchema,
  oasisThemeOptionsSchema,
  bazaarThemeOptionsSchema,
  monoThemeOptionsSchema,
  bloomThemeOptionsSchema,
  mallThemeOptionsSchema,
  previewThemeOptions,
  themeIdSchema,
  themeOptionDefaults,
} from './registry';

describe('shared theme option schemas', () => {
  it('accepts valid meridian options and fills defaults', () => {
    expect(THEME_OPTION_SCHEMAS.meridian.parse({ productView: 'full' })).toEqual({
      productView: 'full',
      showFilters: true,
      showReviews: false,
    });
  });

  it('rejects invalid productView', () => {
    expect(THEME_OPTION_SCHEMAS.meridian.safeParse({ productView: 'evil' }).success).toBe(false);
  });

  it('registry entry is the same schema re-exported by the UI', () => {
    expect(THEME_OPTION_SCHEMAS.meridian).toBe(meridianThemeOptionsSchema);
    expect(THEME_OPTION_SCHEMAS.meridian.parse({})).toEqual({ productView: 'split', showFilters: true, showReviews: false });
  });

  it('accepts valid gallery options and fills defaults', () => {
    expect(THEME_OPTION_SCHEMAS.gallery.parse({ gridMode: 'masonry', imageRatio: '1:1' })).toEqual({
      gridMode: 'masonry',
      imageRatio: '1:1',
      priceVisibility: 'always',
    });
    expect(THEME_OPTION_SCHEMAS.gallery.parse({})).toEqual({ gridMode: 'uniform', imageRatio: '4:5', priceVisibility: 'always' });
    expect(THEME_OPTION_SCHEMAS.gallery).toBe(galleryThemeOptionsSchema);
  });

  it('rejects invalid gallery options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.gallery.safeParse({ gridMode: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.gallery.safeParse({ imageRatio: '16:9' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.gallery.safeParse({ priceVisibility: 'never' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.gallery.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid market options and fills defaults', () => {
    expect(THEME_OPTION_SCHEMAS.market.parse({ gridDensity: 'compact', showSidebar: false })).toEqual({
      gridDensity: 'compact',
      showSidebar: false,
      showDiscountBadge: true,
    });
    expect(THEME_OPTION_SCHEMAS.market.parse({})).toEqual({
      gridDensity: 'comfortable',
      showSidebar: true,
      showDiscountBadge: true,
    });
    expect(THEME_OPTION_SCHEMAS.market).toBe(marketThemeOptionsSchema);
  });

  it('rejects invalid market options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.market.safeParse({ gridDensity: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.market.safeParse({ showSidebar: 'yes' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.market.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid journal options and fills defaults', () => {
    expect(THEME_OPTION_SCHEMAS.journal.parse({ layoutStyle: 'list', showAuthorByline: true })).toEqual({
      layoutStyle: 'list',
      showAuthorByline: true,
      featuredHero: 'on',
    });
    expect(THEME_OPTION_SCHEMAS.journal.parse({})).toEqual({
      layoutStyle: 'editorial',
      showAuthorByline: false,
      featuredHero: 'on',
    });
    expect(THEME_OPTION_SCHEMAS.journal).toBe(journalThemeOptionsSchema);
  });

  it('rejects invalid journal options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.journal.safeParse({ layoutStyle: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.journal.safeParse({ showAuthorByline: 'yes' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.journal.safeParse({ featuredHero: 'huge' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.journal.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid boutique options and fills defaults', () => {
    expect(THEME_OPTION_SCHEMAS.boutique.parse({ heroStyle: 'split', showQuickAdd: false })).toEqual({
      heroStyle: 'split',
      cardHover: 'zoom',
      showQuickAdd: false,
    });
    expect(THEME_OPTION_SCHEMAS.boutique.parse({})).toEqual({
      heroStyle: 'fullscreen',
      cardHover: 'zoom',
      showQuickAdd: true,
    });
    expect(THEME_OPTION_SCHEMAS.boutique).toBe(boutiqueThemeOptionsSchema);
  });

  it('rejects invalid boutique options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.boutique.safeParse({ heroStyle: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.boutique.safeParse({ cardHover: 'flip' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.boutique.safeParse({ showQuickAdd: 'yes' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.boutique.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid street options and fills defaults', () => {
    expect(THEME_OPTION_SCHEMAS.street.parse({ gridColumns: '4', marquee: false, badgeStyle: 'tag' })).toEqual({
      marquee: false,
      gridColumns: '4',
      badgeStyle: 'tag',
    });
    expect(THEME_OPTION_SCHEMAS.street.parse({})).toEqual({ marquee: true, gridColumns: '3', badgeStyle: 'sticker' });
  });

  it('rejects invalid street options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.street.safeParse({ marquee: 'yes' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.street.safeParse({ gridColumns: '5' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.street.safeParse({ badgeStyle: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.street.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid minimal options and fills defaults', () => {
    expect(THEME_OPTION_SCHEMAS.minimal.parse({ gridColumns: '2', showSku: true, headerStyle: 'split' })).toEqual({
      gridColumns: '2',
      showSku: true,
      headerStyle: 'split',
    });
    expect(THEME_OPTION_SCHEMAS.minimal.parse({})).toEqual({ gridColumns: '3', showSku: false, headerStyle: 'center' });
  });

  it('rejects invalid minimal options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.minimal.safeParse({ gridColumns: '1' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.minimal.safeParse({ showSku: 'yes' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.minimal.safeParse({ headerStyle: 'left' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.minimal.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid food options and fills defaults', () => {
    expect(THEME_OPTION_SCHEMAS.food.parse({ menuLayout: 'list', showCategoryTabs: false, priceStyle: 'inline' })).toEqual({
      menuLayout: 'list',
      showCategoryTabs: false,
      priceStyle: 'inline',
    });
    expect(THEME_OPTION_SCHEMAS.food.parse({})).toEqual({ menuLayout: 'grid', showCategoryTabs: true, priceStyle: 'badge' });
    expect(THEME_OPTION_SCHEMAS.food).toBe(foodThemeOptionsSchema);
  });

  it('rejects invalid food options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.food.safeParse({ menuLayout: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.food.safeParse({ showCategoryTabs: 'yes' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.food.safeParse({ priceStyle: 'huge' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.food.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid souq options and fills defaults', () => {
    expect(
      THEME_OPTION_SCHEMAS.souq.parse({
        gridColumns: '2',
        showFilters: false,
        cardStyle: 'flat',
        showDiscountBadge: false,
      }),
    ).toEqual({ gridColumns: '2', showFilters: false, cardStyle: 'flat', showDiscountBadge: false });
    expect(THEME_OPTION_SCHEMAS.souq.parse({})).toEqual({
      gridColumns: '4',
      showFilters: true,
      cardStyle: 'bordered',
      showDiscountBadge: true,
    });
    expect(THEME_OPTION_SCHEMAS.souq).toBe(souqThemeOptionsSchema);
  });

  it('rejects invalid souq options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.souq.safeParse({ gridColumns: '5' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.souq.safeParse({ showFilters: 'yes' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.souq.safeParse({ cardStyle: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.souq.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid oasis options and fills defaults', () => {
    expect(
      THEME_OPTION_SCHEMAS.oasis.parse({ gridColumns: '2', gridStyle: 'gallery', showFilters: false }),
    ).toEqual({ gridColumns: '2', gridStyle: 'gallery', heroLayout: 'overlay', showFilters: false });
    expect(THEME_OPTION_SCHEMAS.oasis.parse({})).toEqual({
      gridColumns: '4',
      gridStyle: 'table',
      heroLayout: 'overlay',
      showFilters: true,
    });
    expect(THEME_OPTION_SCHEMAS.oasis).toBe(oasisThemeOptionsSchema);
  });

  it('rejects invalid oasis options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.oasis.safeParse({ gridStyle: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.oasis.safeParse({ heroLayout: 'video' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.oasis.safeParse({ showFilters: 'yes' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.oasis.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid bazaar options and fills defaults', () => {
    expect(
      THEME_OPTION_SCHEMAS.bazaar.parse({
        gridColumns: '2',
        showFilters: false,
        cardStyle: 'outline',
        headerTone: 'light',
      }),
    ).toEqual({ gridColumns: '2', showFilters: false, cardStyle: 'outline', headerTone: 'light' });
    expect(THEME_OPTION_SCHEMAS.bazaar.parse({})).toEqual({
      gridColumns: '4',
      showFilters: true,
      cardStyle: 'soft',
      headerTone: 'navy',
    });
    expect(THEME_OPTION_SCHEMAS.bazaar).toBe(bazaarThemeOptionsSchema);
  });

  it('rejects invalid bazaar options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.bazaar.safeParse({ gridColumns: '1' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.bazaar.safeParse({ cardStyle: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.bazaar.safeParse({ headerTone: 'dark' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.bazaar.safeParse({ extra: true }).success).toBe(false);
  });

  it('accepts valid mono, bloom and mall options and fills defaults', () => {
    expect(THEME_OPTION_SCHEMAS.mono.parse({ gridColumns: '4', imageRatio: 'square', showPromoBar: false })).toEqual({
      gridColumns: '4',
      imageRatio: 'square',
      showPromoBar: false,
    });
    expect(THEME_OPTION_SCHEMAS.mono).toBe(monoThemeOptionsSchema);
    expect(THEME_OPTION_SCHEMAS.bloom.parse({})).toEqual({ gridColumns: '3', heroMode: 'float', cardRound: 'round' });
    expect(THEME_OPTION_SCHEMAS.bloom).toBe(bloomThemeOptionsSchema);
    expect(THEME_OPTION_SCHEMAS.mall.parse({})).toEqual({ gridColumns: '4', showCategoryCircles: true, rowStyle: 'carousel' });
    expect(THEME_OPTION_SCHEMAS.mall).toBe(mallThemeOptionsSchema);
  });

  it('rejects invalid mono, bloom and mall options and unknown keys', () => {
    expect(THEME_OPTION_SCHEMAS.mono.safeParse({ imageRatio: '16:9' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.mono.safeParse({ extra: true }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.bloom.safeParse({ heroMode: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.bloom.safeParse({ cardRound: 'huge' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.mall.safeParse({ rowStyle: 'evil' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.mall.safeParse({ showCategoryCircles: 'yes' }).success).toBe(false);
    expect(THEME_OPTION_SCHEMAS.mall.safeParse({ extra: true }).success).toBe(false);
  });

  it('derives THEME_IDS and themeIdSchema from the schema registry', () => {
    expect([...THEME_IDS]).toEqual(Object.keys(THEME_OPTION_SCHEMAS));
    for (const id of THEME_IDS) {
      expect(themeIdSchema.safeParse(id).success).toBe(true);
    }
    expect(themeIdSchema.safeParse('evil').success).toBe(false);
    expect(themeIdSchema.safeParse('unknown').success).toBe(false);
    expect(Object.keys(themeOptionDefaults('boutique')).length).toBeGreaterThan(0);
  });

  it('coerces preview params for every theme option and ignores bad values', () => {
    expect(previewThemeOptions({ heroStyle: 'split', showQuickAdd: 'false', evil: 'x' })).toEqual({
      boutique: { heroStyle: 'split', showQuickAdd: false },
    });
    expect(previewThemeOptions({ productView: 'full', showReviews: 'true' })).toEqual({
      meridian: { productView: 'full', showReviews: true },
    });
    expect(previewThemeOptions({ heroStyle: 'evil', showQuickAdd: 'maybe' })).toEqual({});
  });
});
