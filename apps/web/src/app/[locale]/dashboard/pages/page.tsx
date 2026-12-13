import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { PageRow } from '@/lib/types';
import { PagesClient } from './pages-client';

export default async function PagesDashPage({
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
  const pages = await serverFetch<{ items: PageRow[] }>('/merchant/pages', { storeId: store.id });
  return <PagesClient locale={locale} storeId={store.id} initial={pages.items} />;
}
