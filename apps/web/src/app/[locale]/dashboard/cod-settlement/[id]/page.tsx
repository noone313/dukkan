import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { CodSettlementDetail } from '@/lib/types';
import { CodSettlementDetailClient } from './cod-settlement-detail-client';

export default async function CodSettlementDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ store?: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const { store } = await requireDash(locale, (await searchParams).store);

  let detail: CodSettlementDetail;
  try {
    detail = await serverFetch<CodSettlementDetail>(`/merchant/cod-settlements/${id}`, {
      storeId: store.id,
    });
  } catch {
    notFound();
  }

  return (
    <CodSettlementDetailClient
      locale={locale}
      storeId={store.id}
      storeSlug={store.slug}
      initial={detail}
    />
  );
}