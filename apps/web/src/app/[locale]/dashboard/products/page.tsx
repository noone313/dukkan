import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { CategoryRow, Paged, ProductRow, StoreSettingsData } from '@/lib/types';
import { ProductsClient } from './products-client';

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ store?: string; page?: string; q?: string; status?: string; sort?: string; categoryId?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const { store } = await requireDash(locale, sp.store);

  const query = new URLSearchParams();
  for (const key of ['page', 'q', 'status', 'sort', 'categoryId'] as const) {
    if (sp[key]) query.set(key, sp[key]!);
  }

  const [list, categories, settings] = await Promise.all([
    serverFetch<Paged<ProductRow>>(`/merchant/products?${query.toString()}`, { storeId: store.id }),
    serverFetch<{ items: CategoryRow[] }>('/merchant/categories', { storeId: store.id }),
    serverFetch<StoreSettingsData>('/merchant/settings', { storeId: store.id }),
  ]);

  return (
    <ProductsClient
      locale={locale}
      storeId={store.id}
      storeSlug={store.slug}
      currency={settings.store.currency}
      initial={list.items}
      meta={list.meta}
      categories={categories.items}
      query={{ page: sp.page, q: sp.q, status: sp.status, sort: sp.sort, categoryId: sp.categoryId }}
    />
  );
}
