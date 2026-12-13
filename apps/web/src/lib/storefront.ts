import { cache } from 'react';
import { headers } from 'next/headers';
import { serverFetch } from './api';
import type { CategoryNode, ShopConfig } from './types';

export const FONT_VAR: Record<string, string> = {
  cairo: 'var(--font-cairo)',
  tajawal: 'var(--font-tajawal)',
  plex: 'var(--font-plex)',
  inter: 'var(--font-inter)',
  space: 'var(--font-space)',
  playfair: 'var(--font-playfair)',
};

interface PreviewOverrides {
  theme?: string;
  color?: string;
  fontAr?: string;
  fontEn?: string;
  annAr?: string;
  annEn?: string;
  hAr?: string;
  hEn?: string;
  hsAr?: string;
  hsEn?: string;
}

const THEME_IDS = ['minimal', 'modern', 'luxury', 'fresh'];

function parsePreview(raw: string | null): PreviewOverrides | null {
  if (!raw) return null;
  try {
    const decoded = JSON.parse(decodeURIComponent(raw)) as PreviewOverrides;
    return decoded;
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
    if (preview.theme && THEME_IDS.includes(preview.theme)) s.theme = preview.theme as typeof s.theme;
    if (preview.color && /^#[0-9a-fA-F]{6}$/.test(preview.color)) s.primaryColor = preview.color;
    if (preview.fontAr && FONT_VAR[preview.fontAr]) s.fontAr = preview.fontAr;
    if (preview.fontEn && FONT_VAR[preview.fontEn]) s.fontEn = preview.fontEn;
    if (preview.annAr) s.announcementAr = preview.annAr;
    if (preview.annEn) s.announcementEn = preview.annEn;
    if (preview.hAr) s.heroTitleAr = preview.hAr;
    if (preview.hEn) s.heroTitleEn = preview.hEn;
    if (preview.hsAr) s.heroSubtitleAr = preview.hsAr;
    if (preview.hsEn) s.heroSubtitleEn = preview.hsEn;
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
