import { headers } from 'next/headers';

/** Absolute URL for the current request (honors reverse-proxy headers). */
export async function absoluteUrl(path: string): Promise<string> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto =
    h.get('x-forwarded-proto') ?? (host.startsWith('localhost') || host.includes('.localhost') ? 'http' : 'https');
  return `${proto}://${host}${path}`;
}

export function storePath(locale: string, slug: string, rest = ''): string {
  return `/${locale}/s/${slug}${rest}`;
}

/** Canonical storefront URL: subdomain form when enabled, path form otherwise. */
export async function storeCanonical(locale: string, slug: string): Promise<string> {
  if (process.env.ENABLE_SUBDOMAINS === 'true') {
    const h = await headers();
    const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
    const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
    return `${proto}://${slug}.${host.split(':')[0]}${host.includes(':') ? `:${host.split(':')[1]}` : ''}`;
  }
  return absoluteUrl(storePath(locale, slug));
}
