import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { StoreTextsData } from '@/lib/types';
import { StoreTextsClient } from './store-texts-client';

export default async function StoreTextsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ store?: string; locale?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const { user, store } = await requireDash(locale, sp.store);
  const textLocale = sp.locale === 'en' ? 'en' : 'ar';
  const initial = await serverFetch<StoreTextsData>(
    `/merchant/store-texts?locale=${textLocale}&store=${store.slug}`,
    { storeId: store.id },
  );
  return (
    <StoreTextsClient
      locale={locale}
      storeId={store.id}
      storeSlug={store.slug}
      canEdit={user.isSuperAdmin || store.role === 'merchant_owner'}
      initial={initial}
    />
  );
}
