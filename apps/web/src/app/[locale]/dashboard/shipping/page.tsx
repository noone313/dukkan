import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { ShippingRow, StoreSettingsData } from '@/lib/types';
import { ShippingClient } from './shipping-client';

export default async function ShippingPage({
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
  const [list, settings] = await Promise.all([
    serverFetch<{ items: ShippingRow[] }>('/merchant/shipping', { storeId: store.id }),
    serverFetch<StoreSettingsData>('/merchant/settings', { storeId: store.id }),
  ]);
  return (
    <ShippingClient locale={locale} storeId={store.id} currency={settings.store.currency} initial={list.items} />
  );
}
