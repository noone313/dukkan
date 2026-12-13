import type { MetadataRoute } from 'next';
import { serverFetch } from '@/lib/api';

const WEB_URL = (process.env.WEB_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const SUBDOMAINS = process.env.ENABLE_SUBDOMAINS === 'true';

function storeOrigin(slug: string): string {
  if (!SUBDOMAINS) return WEB_URL;
  try {
    const u = new URL(WEB_URL);
    u.hostname = `${slug}.${u.hostname}`;
    return u.toString().replace(/\/$/, '');
  } catch {
    return WEB_URL;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: `${WEB_URL}/ar`, changeFrequency: 'weekly', priority: 1 },
    { url: `${WEB_URL}/en`, changeFrequency: 'weekly', priority: 1 },
  ];

  const data = await serverFetch<{ items: { slug: string; updatedAt: string }[] }>('/public/stores').catch(() => null);
  for (const store of data?.items ?? []) {
    const origin = storeOrigin(store.slug);
    const lastModified = store.updatedAt ? new Date(store.updatedAt) : undefined;
    for (const locale of ['ar', 'en'] as const) {
      const path = SUBDOMAINS ? '' : `/${locale}/s/${store.slug}`;
      const listingPath = SUBDOMAINS ? `/${locale}/s/${store.slug}/products` : `/${locale}/s/${store.slug}/products`;
      entries.push(
        { url: `${origin}${path}`, lastModified, changeFrequency: 'daily', priority: 0.9 },
        { url: `${origin}${listingPath}`, lastModified, changeFrequency: 'daily', priority: 0.7 },
      );
    }
  }
  return entries;
}
