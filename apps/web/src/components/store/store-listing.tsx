import Link from 'next/link';
import type { Locale } from '@dukkan/i18n';
import { serverFetch } from '@/lib/api';
import type { Paged, ShopConfig } from '@/lib/types';
import { StoreToolbar } from './store-toolbar';
import { ListingSwitch, ProductCardGrid } from './theme-blocks';

interface Summary {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  price: string;
  salePrice: string | null;
  images: string[];
  stock: number;
}

export interface StoreListingProps {
  config: ShopConfig;
  locale: Locale;
  base: string;
  path: string;
  title: string;
  subtitle?: string;
  query: { q?: string; sort?: string; category?: string; page?: string };
}

export async function StoreListing({ config, locale, base, path, title, subtitle, query }: StoreListingProps) {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.sort) params.set('sort', query.sort);
  if (query.category) params.set('category', query.category);
  if (query.page) params.set('page', query.page);
  params.set('limit', '24');
  params.set('facets', 'true');

  const data = await serverFetch<Paged<Summary> & { facets?: { categories: { categoryId: string | null; count: number }[] } }>(
    `/storefront/${config.store.slug}/products?${params.toString()}`,
  ).catch(() => null);
  const items = data?.items ?? [];
  const meta = data?.meta ?? { page: 1, limit: 24, total: 0, totalPages: 1, hasNext: false, hasPrev: false };
  const facets = data?.facets?.categories;

  const pageHref = (page: number) => {
    const p = new URLSearchParams();
    if (query.q) p.set('q', query.q);
    if (query.sort) p.set('sort', query.sort);
    if (page > 1) p.set('page', String(page));
    const qs = p.toString();
    return qs ? `${path}?${qs}` : path;
  };

  const props = { store: config.store, locale, base, categories: config.categories };
  const labels = {    empty: locale === 'ar' ? 'لا توجد منتجات مطابقة' : 'No products match your search',
    emptyHint: locale === 'ar' ? 'جرّب كلمة بحث أخرى أو تصفّح جميع المنتجات.' : 'Try another search term or browse all products.',
    results: locale === 'ar' ? `${meta.total} منتج` : `${meta.total} products`,
    prev: locale === 'ar' ? 'السابق' : 'Previous',
    next: locale === 'ar' ? 'التالي' : 'Next',
    page: locale === 'ar' ? 'صفحة' : 'Page',
    of: locale === 'ar' ? 'من' : 'of',
    all: locale === 'ar' ? 'كل المنتجات' : 'All products',
    sort: locale === 'ar' ? 'ترتيب' : 'Sort',
    search: locale === 'ar' ? 'بحث…' : 'Search…',
  };

  const sortOptions = [
    { value: 'newest', label: locale === 'ar' ? 'الأحدث' : 'Newest' },
    { value: 'price_asc', label: locale === 'ar' ? 'السعر: الأقل أولاً' : 'Price: low to high' },
    { value: 'price_desc', label: locale === 'ar' ? 'السعر: الأعلى أولاً' : 'Price: high to low' },
  ];

  return (
    <ListingSwitch
      themeId={config.store.theme}
      store={config.store}
      locale={locale}
      base={base}
      categories={config.categories}
      products={items}
      meta={meta}
      facets={facets}
      path={path}
      query={query}
      title={title}
      subtitle={subtitle}
    >
      <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-sm" style={{ color: 'var(--st-muted)' }}>
            {subtitle}
          </p>
        ) : null}
      </div>

      <div className="mb-6 space-y-3">
        <StoreToolbar
          q={query.q ?? ''}
          sort={query.sort ?? 'newest'}
          placeholder={labels.search}
          sortLabel={labels.sort}
          sortOptions={sortOptions}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--st-muted)' }}>
          <span>{labels.results}</span>
          {query.category ? (
            <Link href={pageHref(1).split('?')[0] ?? path} style={{ color: 'var(--st-primary)' }}>
              {labels.all}
            </Link>
          ) : null}
        </div>
      </div>

      {items.length === 0 ? (
        <div
          className="rounded-[var(--st-radius)] border px-6 py-16 text-center"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <p className="font-medium">{labels.empty}</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--st-muted)' }}>
            {labels.emptyHint}
          </p>
        </div>
      ) : (
        <ProductCardGrid
          {...props}
          themeId={config.store.theme}
          products={items}
          className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
        />
      )}

      {meta.totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-3 text-sm">
          {meta.hasPrev ? (
            <Link
              href={pageHref(meta.page - 1)}
              className="rounded-[var(--st-radius)] border px-4 py-2"
              style={{ borderColor: 'var(--st-border)' }}
            >
              {labels.prev}
            </Link>
          ) : (
            <span
              className="rounded-[var(--st-radius)] border px-4 py-2 opacity-40"
              style={{ borderColor: 'var(--st-border)' }}
            >
              {labels.prev}
            </span>
          )}
          <span style={{ color: 'var(--st-muted)' }}>
            {labels.page} {meta.page} {labels.of} {meta.totalPages}
          </span>
          {meta.hasNext ? (
            <Link
              href={pageHref(meta.page + 1)}
              className="rounded-[var(--st-radius)] border px-4 py-2"
              style={{ borderColor: 'var(--st-border)' }}
            >
              {labels.next}
            </Link>
          ) : (
            <span
              className="rounded-[var(--st-radius)] border px-4 py-2 opacity-40"
              style={{ borderColor: 'var(--st-border)' }}
            >
              {labels.next}
            </span>
          )}
        </div>
      ) : null}
      </div>
    </ListingSwitch>
  );
}
