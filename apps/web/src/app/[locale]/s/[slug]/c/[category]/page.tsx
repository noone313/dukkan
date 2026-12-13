import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { StoreListing } from '@/components/store/store-listing';
import { isLocale } from '@/lib/format';
import { findCategory, getStoreConfig } from '@/lib/storefront';

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string; category: string }>;
  searchParams: Promise<{ q?: string; sort?: string; page?: string }>;
}) {
  const { locale, slug, category } = await params;
  const sp = await searchParams;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();
  const node = findCategory(config.categories, decodeURIComponent(category));
  if (!node) notFound();

  return (
    <StoreListing
      config={config}
      locale={locale as Locale}
      base={`/${locale}/s/${slug}`}
      path={`/${locale}/s/${slug}/c/${node.slug}`}
      title={locale === 'ar' ? node.nameAr : node.nameEn}
      subtitle={locale === 'ar' ? 'تصفّح منتجات القسم' : 'Browse products in this category'}
      query={{ ...sp, category: node.slug }}
    />
  );
}
