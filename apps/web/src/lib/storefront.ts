import { cache } from 'react';
import { headers } from 'next/headers';
import { THEME_IDS, previewThemeOptions } from '@dukkan/shared';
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

type PreviewOverrides = Record<string, string>;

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
    // Theme options are derived from THEME_OPTION_SCHEMAS: every enum/boolean field is picked up automatically.
    const themeOptionsPreview = previewThemeOptions(preview);
    if (Object.keys(themeOptionsPreview).length) {
      const themeOptions = { ...(s.themeOptions ?? {}) };
      for (const [id, opts] of Object.entries(themeOptionsPreview)) {
        themeOptions[id] = { ...(themeOptions[id] ?? {}), ...opts };
      }
      s.themeOptions = themeOptions;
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
