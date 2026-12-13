import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { CouponRow, StoreSettingsData } from '@/lib/types';
import { CouponsClient } from './coupons-client';

export default async function CouponsPage({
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
  const [coupons, settings] = await Promise.all([
    serverFetch<{ items: CouponRow[] }>('/merchant/coupons', { storeId: store.id }),
    serverFetch<StoreSettingsData>('/merchant/settings', { storeId: store.id }),
  ]);
  return (
    <CouponsClient locale={locale} storeId={store.id} currency={settings.store.currency} initial={coupons.items} />
  );
}
