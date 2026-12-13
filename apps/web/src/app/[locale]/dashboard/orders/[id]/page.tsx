import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { OrderDetailData } from '@/lib/types';
import { OrderDetailClient } from './order-detail-client';

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ store?: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const { store } = await requireDash(locale, sp.store);

  let data: OrderDetailData;
  try {
    data = await serverFetch<OrderDetailData>(`/merchant/orders/${id}`, { storeId: store.id });
  } catch {
    notFound();
  }

  return <OrderDetailClient locale={locale} storeId={store.id} storeSlug={store.slug} initial={data} />;
}
