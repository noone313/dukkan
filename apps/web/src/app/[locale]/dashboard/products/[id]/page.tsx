import { notFound } from 'next/navigation';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import type { CategoryRow, ProductDetail, VariantRow } from '@/lib/types';
import { ProductForm } from '../product-form';

export default async function EditProductPage({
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

  let data: { product: ProductDetail; variants: VariantRow[] };
  try {
    data = await serverFetch<{ product: ProductDetail; variants: VariantRow[] }>(`/merchant/products/${id}`, {
      storeId: store.id,
    });
  } catch {
    notFound();
  }
  const categories = await serverFetch<{ items: CategoryRow[] }>('/merchant/categories', { storeId: store.id });

  return (
    <ProductForm
      locale={locale}
      storeId={store.id}
      storeSlug={store.slug}
      categories={categories.items}
      initial={data}
    />
  );
}
