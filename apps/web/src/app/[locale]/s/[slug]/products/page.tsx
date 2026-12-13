import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { StoreListing } from '@/components/store/store-listing';
import { isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ q?: string; sort?: string; page?: string }>;
}) {
  const { locale, slug } = await params;
  const sp = await searchParams;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();

  return (
    <StoreListing
      config={config}
      locale={locale as Locale}
      base={`/${locale}/s/${slug}`}
      path={`/${locale}/s/${slug}/products`}
      title={locale === 'ar' ? 'كل المنتجات' : 'All products'}
      subtitle={locale === 'ar' ? 'تصفّح تشكيلة المتجر كاملة' : "Browse the store's full collection"}
      query={sp}
    />
  );
}
