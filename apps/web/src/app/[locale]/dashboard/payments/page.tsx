import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { PaymentMethodRow } from '@/lib/types';
import { PaymentsClient } from './payments-client';

export default async function PaymentsPage({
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
  const list = await serverFetch<{ items: PaymentMethodRow[] }>('/merchant/payment-methods', { storeId: store.id });
  return <PaymentsClient locale={locale} storeId={store.id} initial={list.items} />;
}
