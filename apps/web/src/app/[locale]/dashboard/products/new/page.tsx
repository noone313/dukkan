import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { CategoryRow } from '@/lib/types';
import { ProductForm } from '../product-form';

export default async function NewProductPage({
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
  return (
    <ProductForm locale={locale} storeId={store.id} storeSlug={store.slug} categories={categories.items} initial={null} />
  );
}
