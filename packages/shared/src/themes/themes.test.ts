import { describe, expect, it } from 'vitest';
import {
  THEME_OPTION_SCHEMAS,
  boutiqueThemeOptionsSchema,
  galleryThemeOptionsSchema,
  journalThemeOptionsSchema,
  marketThemeOptionsSchema,
  meridianThemeOptionsSchema,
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
});
