import { cache } from 'react';
import { headers } from 'next/headers';
import { THEME_IDS } from '@dukkan/config';
import { serverFetch } from './api';
import type { CategoryNode, ShopConfig } from './types';

export const FONT_VAR: Record<string, string> = {
  cairo: 'var(--font-cairo)',
  tajawal: 'var(--font-tajawal)',
  plex: 'var(--font-plex)',
  inter: 'var(--font-inter)',
  space: 'var(--font-space)',
  playfair: 'var(--font-playfair)',
  cormorant: 'var(--font-cormorant)',
  notoNaskh: 'var(--font-noto-naskh)',
  manrope: 'var(--font-manrope)',
  amiri: 'var(--font-amiri)',
  nunito: 'var(--font-nunito)',
  alexandria: 'var(--font-alexandria)',
  readex: 'var(--font-readex)',
  dmSans: 'var(--font-dm-sans)',
};

interface PreviewOverrides {
  theme?: string;
  color?: string;
  accent?: string;
  radius?: string;
  motion?: string;
  hidden?: string;
  fontAr?: string;
  fontEn?: string;
  annAr?: string;
  annEn?: string;
  hAr?: string;
  hEn?: string;
  hsAr?: string;
  hsEn?: string;
  productView?: string;
  showFilters?: string;
  showReviews?: string;
  // FIX: gallery and market theme options
  gridMode?: string;
  imageRatio?: string;
  priceVisibility?: string;
  gridDensity?: string;
  showSidebar?: string;
  showDiscountBadge?: string;
  // FIX: journal and boutique theme options
  layoutStyle?: string;
  showAuthorByline?: string;
  featuredHero?: string;
  heroStyle?: string;
  cardHover?: string;
  showQuickAdd?: string;
}

// REVIEW-FIX: use canonical THEME_IDS from @dukkan/config instead of local duplicate
const RADIUS_IDS = ['sharp', 'soft', 'round'];
const MOTION_IDS = ['full', 'reduced', 'off'];
const SECTION_IDS = ['hero', 'categories', 'featured', 'newArrivals'];

function parsePreview(raw: string | null): PreviewOverrides | null {
  if (!raw) return null;
  try {
    return JSON.parse(decodeURIComponent(raw)) as PreviewOverrides;
  } catch {
    return null;
  }
}

export const getStoreConfig = cache(async (slug: string): Promise<ShopConfig | null> => {
  const config = await serverFetch<ShopConfig>(`/storefront/${encodeURIComponent(slug)}`).catch(() => null);
  if (!config) return null;
  const h = await headers();
  const preview = parsePreview(h.get('x-store-preview'));
  if (preview) {
    const s = config.store;
    if (preview.theme && (THEME_IDS as readonly string[]).includes(preview.theme)) s.theme = preview.theme as typeof s.theme;
    if (preview.color && /^#[0-9a-fA-F]{6}$/.test(preview.color)) s.primaryColor = preview.color;
    if (preview.accent && /^#[0-9a-fA-F]{6}$/.test(preview.accent)) s.accentColor = preview.accent;
    if (preview.radius && RADIUS_IDS.includes(preview.radius)) s.radiusStyle = preview.radius as typeof s.radiusStyle;
    if (preview.motion && MOTION_IDS.includes(preview.motion)) s.motionLevel = preview.motion as typeof s.motionLevel;
    if (preview.hidden !== undefined) {
      s.hiddenSections = preview.hidden
        .split(',')
        .map((x) => x.trim())
        .filter((x) => SECTION_IDS.includes(x));
    }
    if (preview.fontAr && FONT_VAR[preview.fontAr]) s.fontAr = preview.fontAr;
    if (preview.fontEn && FONT_VAR[preview.fontEn]) s.fontEn = preview.fontEn;
    if (preview.annAr) s.announcementAr = preview.annAr;
    if (preview.annEn) s.announcementEn = preview.annEn;
    if (preview.hAr) s.heroTitleAr = preview.hAr;
    if (preview.hEn) s.heroTitleEn = preview.hEn;
    if (preview.hsAr) s.heroSubtitleAr = preview.hsAr;
    if (preview.hsEn) s.heroSubtitleEn = preview.hsEn;
    if (preview.productView === 'split' || preview.productView === 'full' || preview.showFilters !== undefined || preview.showReviews !== undefined) {
      const currentMeridian = (s.themeOptions?.meridian ?? {}) as Record<string, unknown>;
      s.themeOptions = {
        ...(s.themeOptions ?? {}),
        meridian: {
          ...currentMeridian,
          ...(preview.productView === 'split' || preview.productView === 'full' ? { productView: preview.productView } : {}),
          ...(preview.showFilters === 'true' || preview.showFilters === 'false' ? { showFilters: preview.showFilters === 'true' } : {}),
          ...(preview.showReviews === 'true' || preview.showReviews === 'false' ? { showReviews: preview.showReviews === 'true' } : {}),
        },
      };
    }
    // FIX: merge gallery option preview params
    if (
      preview.gridMode === 'uniform' || preview.gridMode === 'masonry' ||
      preview.imageRatio === '4:5' || preview.imageRatio === '1:1' || preview.imageRatio === '3:4' ||
      preview.priceVisibility === 'always' || preview.priceVisibility === 'hover'
    ) {
      const currentGallery = (s.themeOptions?.gallery ?? {}) as Record<string, unknown>;
      s.themeOptions = {
        ...(s.themeOptions ?? {}),
        gallery: {
          ...currentGallery,
          ...(preview.gridMode === 'uniform' || preview.gridMode === 'masonry' ? { gridMode: preview.gridMode } : {}),
          ...(preview.imageRatio === '4:5' || preview.imageRatio === '1:1' || preview.imageRatio === '3:4' ? { imageRatio: preview.imageRatio } : {}),
          ...(preview.priceVisibility === 'always' || preview.priceVisibility === 'hover' ? { priceVisibility: preview.priceVisibility } : {}),
        },
      };
    }
    // FIX: merge market option preview params
    if (
      preview.gridDensity === 'comfortable' || preview.gridDensity === 'compact' ||
      preview.showSidebar !== undefined || preview.showDiscountBadge !== undefined
    ) {
      const currentMarket = (s.themeOptions?.market ?? {}) as Record<string, unknown>;
      s.themeOptions = {
        ...(s.themeOptions ?? {}),
        market: {
          ...currentMarket,
          ...(preview.gridDensity === 'comfortable' || preview.gridDensity === 'compact' ? { gridDensity: preview.gridDensity } : {}),
          ...(preview.showSidebar === 'true' || preview.showSidebar === 'false' ? { showSidebar: preview.showSidebar === 'true' } : {}),
          ...(preview.showDiscountBadge === 'true' || preview.showDiscountBadge === 'false' ? { showDiscountBadge: preview.showDiscountBadge === 'true' } : {}),
        },
      };
    }
    // FIX: merge journal option preview params
    if (
      preview.layoutStyle === 'editorial' || preview.layoutStyle === 'list' ||
      preview.showAuthorByline !== undefined ||
      preview.featuredHero === 'on' || preview.featuredHero === 'off'
    ) {
      const currentJournal = (s.themeOptions?.journal ?? {}) as Record<string, unknown>;
      s.themeOptions = {
        ...(s.themeOptions ?? {}),
        journal: {
          ...currentJournal,
          ...(preview.layoutStyle === 'editorial' || preview.layoutStyle === 'list' ? { layoutStyle: preview.layoutStyle } : {}),
          ...(preview.showAuthorByline === 'true' || preview.showAuthorByline === 'false' ? { showAuthorByline: preview.showAuthorByline === 'true' } : {}),
          ...(preview.featuredHero === 'on' || preview.featuredHero === 'off' ? { featuredHero: preview.featuredHero } : {}),
        },
      };
    }
    // FIX: merge boutique option preview params
    if (
      preview.heroStyle === 'fullscreen' || preview.heroStyle === 'split' ||
      preview.cardHover === 'zoom' || preview.cardHover === 'second-image' ||
      preview.showQuickAdd !== undefined
    ) {
      const currentBoutique = (s.themeOptions?.boutique ?? {}) as Record<string, unknown>;
      s.themeOptions = {
        ...(s.themeOptions ?? {}),
        boutique: {
          ...currentBoutique,
          ...(preview.heroStyle === 'fullscreen' || preview.heroStyle === 'split' ? { heroStyle: preview.heroStyle } : {}),
          ...(preview.cardHover === 'zoom' || preview.cardHover === 'second-image' ? { cardHover: preview.cardHover } : {}),
          ...(preview.showQuickAdd === 'true' || preview.showQuickAdd === 'false' ? { showQuickAdd: preview.showQuickAdd === 'true' } : {}),
        },
      };
    }
  }
  return config;
});

export function findCategory(nodes: CategoryNode[], slug: string): CategoryNode | null {
  for (const node of nodes) {
    if (node.slug === slug) return node;
    const child = findCategory(node.children, slug);
    if (child) return child;
  }
  return null;
}

export async function getCustomer(slug: string): Promise<{ id: string; name: string; email: string; phone: string | null } | null> {
  try {
    const data = await serverFetch<{ customer: { id: string; name: string; email: string; phone: string | null } }>(
      `/storefront/${encodeURIComponent(slug)}/account/me`,
    );
    return data.customer;
  } catch {
    return null;
  }
}
