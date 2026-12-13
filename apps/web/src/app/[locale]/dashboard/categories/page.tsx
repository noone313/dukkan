import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { CategoryRow } from '@/lib/types';
import { CategoriesClient } from './categories-client';

export default async function CategoriesPage({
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
  const categories = await serverFetch<{ items: CategoryRow[] }>('/merchant/categories', { storeId: store.id });
  return <CategoriesClient locale={locale} storeId={store.id} initial={categories.items} />;
}
