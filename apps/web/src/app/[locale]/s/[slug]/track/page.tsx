import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { TrackLookupClient } from '@/components/store/track-lookup-client';
import { isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';

export default async function TrackLookupPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();
  const base = `/${locale}/s/${slug}`;

  return (
    <TrackLookupClient
      slug={slug}
      base={base}
      locale={locale as Locale}
      storeName={config.store.name}
      currency={config.store.currency}
    />
  );
}
