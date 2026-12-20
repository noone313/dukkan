import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { OrderRow, Paged, StoreSettingsData } from '@/lib/types';
import { OrdersClient } from './orders-client';

export default async function OrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ store?: string; page?: string; q?: string; status?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const { store } = await requireDash(locale, sp.store);

  const query = new URLSearchParams();
  for (const key of ['page', 'q', 'status'] as const) {
    if (sp[key]) query.set(key, sp[key]!);
  }
  const list = await serverFetch<Paged<OrderRow>>(`/merchant/orders?${query.toString()}`, { storeId: store.id });
  const settings = await serverFetch<{ settings: StoreSettingsData['settings'] }>('/merchant/settings', {
    storeId: store.id,
  });

  return (
    <OrdersClient
      locale={locale}
      storeId={store.id}
      storeSlug={store.slug}
      storeName={store.name}
      initial={list.items}
      meta={list.meta}
      query={{ q: sp.q, status: sp.status, page: sp.page }}
      initialTemplates={settings.settings.whatsappTemplates}
    />
  );
}
