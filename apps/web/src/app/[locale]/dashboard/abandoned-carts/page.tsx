import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { AbandonedCartPage } from '@/lib/types';
import { AbandonedCartsClient } from './abandoned-carts-client';

export default async function AbandonedCartsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ store?: string; page?: string; q?: string; status?: string; abandoned?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const { store } = await requireDash(locale, sp.store);

  const query = new URLSearchParams();
  for (const key of ['page', 'q', 'status', 'abandoned'] as const) {
    if (sp[key]) query.set(key, sp[key]!);
  }
  const list = await serverFetch<AbandonedCartPage>(`/merchant/abandoned-carts?${query.toString()}`, {
    storeId: store.id,
  });

  return (
    <AbandonedCartsClient
      locale={locale}
      storeId={store.id}
      storeSlug={store.slug}
      initial={list.items}
      meta={list.meta}
      query={{ q: sp.q, status: sp.status, abandoned: sp.abandoned, page: sp.page }}
    />
  );
}