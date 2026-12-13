import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { StoreSettingsData } from '@/lib/types';
import { SettingsClient } from './settings-client';

interface ApiKeyRow {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export default async function SettingsPage({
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
  const [settings, keys] = await Promise.all([
    serverFetch<StoreSettingsData>('/merchant/settings', { storeId: store.id }),
    serverFetch<{ items: ApiKeyRow[] }>('/merchant/api-keys', { storeId: store.id }),
  ]);
  return (
    <SettingsClient
      locale={locale}
      storeId={store.id}
      storeSlug={store.slug}
      initial={settings}
      apiKeys={keys.items}
      canEdit={settings.memberRole === 'merchant_owner'}
    />
  );
}
