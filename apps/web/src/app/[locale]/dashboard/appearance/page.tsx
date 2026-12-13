import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { StoreSettingsData } from '@/lib/types';
import { AppearanceClient } from './appearance-client';

export default async function AppearancePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ store?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const { store } = await requireDash(locale, sp.store);
  const settings = await serverFetch<StoreSettingsData>('/merchant/settings', { storeId: store.id });
  return (
    <AppearanceClient
      locale={locale}
      storeId={store.id}
      storeSlug={store.slug}
      initial={settings}
      canEdit={settings.memberRole === 'merchant_owner'}
    />
  );
}
