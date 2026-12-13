import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { StaffRow, StoreSettingsData } from '@/lib/types';
import { StaffClient } from './staff-client';

export default async function StaffPage({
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
    serverFetch<{ items: StaffRow[] }>('/merchant/staff', { storeId: store.id }),
    serverFetch<StoreSettingsData>('/merchant/settings', { storeId: store.id }),
  ]);
  return (
    <StaffClient
      locale={locale}
      storeId={store.id}
      canManage={settings.memberRole === 'merchant_owner'}
      initial={list.items}
    />
  );
}
