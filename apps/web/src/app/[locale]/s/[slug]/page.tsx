import { notFound } from 'next/navigation';
import { serverFetch } from '@/lib/api';
import { isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';
import { StoreHome } from '@/components/store/theme-blocks';
import type { Locale } from '@dukkan/i18n';
import type { Paged, ShopConfig } from '@/lib/types';

const DEFAULT_ORDER = ['hero', 'categories', 'featured', 'newArrivals'];

type ProductSummary = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  price: string;
  salePrice: string | null;
  images: string[];
  stock: number;
};

async function loadProducts(config: ShopConfig, query: string): Promise<ProductSummary[]> {
  const data = await serverFetch<Paged<ProductSummary>>(`/storefront/${config.store.slug}/products?${query}`).catch(
    () => null,
  );
  return data?.items ?? [];
}

export default async function StoreHomePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();

  const sections = (config.store.sectionsOrder.length > 0 ? config.store.sectionsOrder : DEFAULT_ORDER).filter(
    (key) => !(config.store.hiddenSections ?? []).includes(key),
  );
  const base = `/${locale}/s/${slug}`;
  const [featured, latest] = await Promise.all([
    loadProducts(config, 'featured=true&limit=8'),
    loadProducts(config, 'limit=8'),
  ]);

  return (
    <StoreHome
      themeId={config.store.theme}
      store={config.store}
      locale={locale as Locale}
      base={base}
      categories={config.categories}
      sections={sections}
      featured={featured}
      latest={latest}
      pages={config.pages.map((p) => ({ slug: p.slug, title: locale === 'ar' ? p.titleAr : p.titleEn }))}
      viewAllHref={`${base}/products`}
    />
  );
}
