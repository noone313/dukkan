import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { CodSettlement, CodSettlementSummary } from '@/lib/types';
import { CodSettlementClient } from './cod-settlement-client';

export default async function CodSettlementPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ store?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { user, store } = await requireDash(locale, (await searchParams).store);
  const canManage = user.isSuperAdmin || store.role === 'merchant_owner';

  const [summary, list] = await Promise.all([
    serverFetch<CodSettlementSummary>('/merchant/cod-settlements/summary', { storeId: store.id }),
    serverFetch<{ items: CodSettlement[] }>('/merchant/cod-settlements', { storeId: store.id }),
  ]);

  return (
    <CodSettlementClient
      locale={locale}
      storeId={store.id}
      storeSlug={store.slug}
      canManage={canManage}
      initialSummary={summary}
      initialSettlements={list.items}
    />
  );
}