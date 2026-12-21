// souq theme - listing: filter rail on desktop, filter sheet on mobile, dense grid
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Filter, PackageSearch, X } from 'lucide-react';
import type { ThemeListingProps } from '../types';
import { cx } from '../shared';
import { ThemeButton } from '../../primitives';
import { ProductCard, souqGrid, souqOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, facets, path, query, title, subtitle }: ThemeListingProps) {
  const [filters, setFilters] = useState(false);
  const opts = souqOptions(store);
  const activeCategory = query.category ? categories.find((c) => c.slug === query.category) : null;
  const countFor = (id: string | null) =>
    id === null ? meta.total : (facets?.find((facet) => facet.categoryId === id)?.count ?? 0);
  const sortOptions = [
    { value: 'newest', label: t(locale, 'الأحدث', 'Newest') },
    { value: 'price_asc', label: t(locale, 'السعر: من الأقل', 'Price: low to high') },
    { value: 'price_desc', label: t(locale, 'السعر: من الأعلى', 'Price: high to low') },
  ];
  const href = (next: { sort?: string; category?: string | null; page?: number }) => {
    const params = new URLSearchParams();
    if (query.q) params.set('q', query.q);
    const sort = next.sort ?? query.sort;
    if (sort) params.set('sort', sort);
    const category = next.category === undefined ? query.category : next.category;
    if (category) params.set('category', category);
    const page = next.page ?? 1;
    if (page > 1) params.set('page', String(page));
    const qs = params.toString();
    return qs ? `${path}?${qs}` : path;
  };
  const hasFilters = Boolean(query.q || query.category || (query.sort && query.sort !== 'newest'));

  const filterBody = (
    <>
      <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-3">
        <p className="text-[13px] font-semibold">{t(locale, 'الأقسام', 'Categories')}</p>
        <Link href={href({ category: null, page: 1 })} className="text-[11px] font-medium text-[var(--st-primary)] hover:underline">
          {t(locale, 'الكل', 'All')}
        </Link>
      </div>
      <nav className="flex flex-col py-2">
        {categories.map((category) => {
          const active = activeCategory?.id === category.id;
          return (
            <Link
              key={category.id}
              href={href({ category: category.slug, page: 1 })}
              className={cx(
                'flex min-h-10 items-center justify-between gap-2 rounded-[calc(var(--st-radius)*0.7)] px-2 text-[12.5px] transition-colors hover:bg-[var(--st-band)]',
                active && 'bg-[var(--st-band)] font-semibold text-[var(--st-primary)]',
              )}
            >
              <span className="truncate">{locale === 'ar' ? category.nameAr : category.nameEn}</span>
              <span className="rounded-full bg-[var(--st-bg)] px-1.5 text-[10.5px] tabular-nums text-[var(--st-muted)]">
                {countFor(category.id)}
              </span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-[var(--st-border)] pt-3">
        <p className="mb-2 text-[13px] font-semibold">{t(locale, 'الترتيب', 'Sort')}</p>
        <div className="flex flex-col gap-1">
          {sortOptions.map((option) => (
            <Link
              key={option.value}
              href={href({ sort: option.value, page: 1 })}
              className={cx(
                'flex min-h-10 items-center gap-2 rounded-[calc(var(--st-radius)*0.7)] px-2 text-[12.5px] transition-colors hover:bg-[var(--st-band)]',
                (query.sort ?? 'newest') === option.value && 'bg-[var(--st-band)] font-semibold text-[var(--st-primary)]',
              )}
            >
              <span
                aria-hidden
                className={cx(
                  'size-2 rounded-full border',
                  (query.sort ?? 'newest') === option.value
                    ? 'border-[var(--st-primary)] bg-[var(--st-primary)]'
                    : 'border-[var(--st-border)]',
                )}
              />
              {option.label}
            </Link>
          ))}
        </div>
      </div>
      {hasFilters ? (
        <Link
          href={path}
          className="mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-[calc(var(--st-radius)*0.7)] border border-[var(--st-border)] text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]"
        >
          {t(locale, 'مسح كل الفلاتر', 'Clear all filters')}
        </Link>
      ) : null}
    </>
  );

  return (
    <div
      className="mx-auto max-w-7xl px-4 pb-16 pt-5"
      data-testid="souq-listing"
      data-grid-columns={opts.gridColumns}
      data-show-filters={String(opts.showFilters)}
      data-card-style={opts.cardStyle}
      data-show-discount-badge={String(opts.showDiscountBadge)}
    >
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--st-muted)]" aria-label={t(locale, 'مسار التنقل', 'Breadcrumb')}>
        <Link href={base} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">
          {t(locale, 'الرئيسية', 'Home')}
        </Link>
        <ChevronLeft className="size-3 rtl:hidden" aria-hidden />
        <ChevronRight className="hidden size-3 rtl:block" aria-hidden />
        <span className="text-[var(--st-fg)]">{title}</span>
      </nav>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--st-border)] pb-4">
        <div>
          <h1 className="font-[family-name:var(--st-font-display)] text-[24px] font-semibold tracking-tight md:text-[30px]">{title}</h1>
          <p className="mt-1 text-[12px] text-[var(--st-muted)]">
            {t(locale, `${meta.total} منتج`, `${meta.total} products`)}
            {subtitle ? ` · ${subtitle}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeButton
            bare
            type="button"
            onClick={() => setFilters(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--st-radius)] border border-[var(--st-border)] px-3 text-[12px] lg:hidden"
          >
            <Filter className="size-4" aria-hidden />
            {t(locale, 'تصفية', 'Filter')}
          </ThemeButton>
          <label className="flex items-center gap-2 text-[12px] text-[var(--st-muted)]">
            <span className="hidden sm:inline">{t(locale, 'ترتيب', 'Sort')}</span>
            <select
              value={query.sort ?? 'newest'}
              onChange={(event) => {
                window.location.href = href({ sort: event.target.value, page: 1 });
              }}
              className="h-11 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-2 text-[12px] text-[var(--st-fg)]"
              aria-label={t(locale, 'ترتيب المنتجات', 'Sort products')}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {query.q || activeCategory ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {query.q ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-3 py-1 text-[11.5px]">
              {t(locale, 'بحث:', 'Search:')} {query.q}
            </span>
          ) : null}
          {activeCategory ? (
            <Link
              href={href({ category: null, page: 1 })}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--st-primary)] px-3 py-1 text-[11.5px] text-[var(--st-primary-fg)]"
            >
              {locale === 'ar' ? activeCategory.nameAr : activeCategory.nameEn}
              <X className="size-3.5" aria-hidden />
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className={cx('grid gap-6', opts.showFilters ? 'lg:grid-cols-[236px_1fr]' : 'lg:grid-cols-1')}>
        {opts.showFilters ? (
          <aside className="hidden lg:block" data-testid="souq-sidebar">
            <div className="sticky top-[150px] rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4">{filterBody}</div>
          </aside>
        ) : null}

        <div className="min-w-0">
          {products.length === 0 ? (
            <div className="flex flex-col items-center rounded-[var(--st-radius)] border border-dashed border-[var(--st-border)] bg-[var(--st-card)] px-6 py-20 text-center">
              <PackageSearch className="size-10 text-[var(--st-muted)]" aria-hidden />
              <p className="mt-4 text-[15px] font-semibold">{t(locale, 'لا نتائج مطابقة', 'No matching products')}</p>
              <p className="mt-1 max-w-sm text-[12.5px] leading-6 text-[var(--st-muted)]">
                {t(locale, 'جرّب بحثاً آخر أو تصفح كل الأقسام.', 'Try another search or browse all categories.')}
              </p>
              <Link
                href={path}
                className="mt-5 inline-flex min-h-11 items-center rounded-[var(--st-radius)] bg-[var(--st-primary)] px-5 text-[12.5px] font-medium text-[var(--st-primary-fg)]"
              >
                {t(locale, 'عرض كل المنتجات', 'View all products')}
              </Link>
            </div>
          ) : (
            <div className={`grid gap-3 ${souqGrid(opts.gridColumns)}`} data-testid="souq-grid">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  store={store}
                  locale={locale}
                  base={base}
                  categories={categories}
                  product={product}
                />
              ))}
            </div>
          )}

          {meta.totalPages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-1.5 text-[12px]">
              {meta.hasPrev ? (
                <Link href={href({ page: meta.page - 1 })} className="grid h-10 min-w-10 place-items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-2 hover:border-[var(--st-primary)]" aria-label={t(locale, 'السابق', 'Previous')}>
                  <ChevronRight className="size-4 rtl:hidden" aria-hidden />
                  <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
                </Link>
              ) : null}
              {Array.from({ length: Math.min(5, meta.totalPages) }, (_, index) => {
                const page = Math.max(1, Math.min(meta.totalPages - 4, meta.page - 2)) + index;
                if (page > meta.totalPages) return null;
                return (
                  <Link
                    key={page}
                    href={href({ page })}
                    className={cx(
                      'grid size-10 place-items-center rounded-[var(--st-radius)] border tabular-nums',
                      page === meta.page
                        ? 'border-[var(--st-primary)] bg-[var(--st-primary)] font-semibold text-[var(--st-primary-fg)]'
                        : 'border-[var(--st-border)] hover:border-[var(--st-primary)]',
                    )}
                  >
                    {page}
                  </Link>
                );
              })}
              {meta.hasNext ? (
                <Link href={href({ page: meta.page + 1 })} className="grid h-10 min-w-10 place-items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-2 hover:border-[var(--st-primary)]" aria-label={t(locale, 'التالي', 'Next')}>
                  <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
                  <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {filters ? (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <ThemeButton
            bare
            type="button"
            aria-label={t(locale, 'إغلاق', 'Close')}
            onClick={() => setFilters(false)}
            className="absolute inset-0 bg-black/35"
          />
          <div className="st-pop relative max-h-[82vh] w-full overflow-y-auto rounded-t-[14px] border border-[var(--st-border)] bg-[var(--st-card)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">{t(locale, 'تصفية النتائج', 'Filter results')}</h2>
              <ThemeButton
                bare
                type="button"
                onClick={() => setFilters(false)}
                className="grid size-11 place-items-center rounded-full border border-[var(--st-border)]"
                aria-label={t(locale, 'إغلاق', 'Close')}
              >
                <X className="size-4" aria-hidden />
              </ThemeButton>
            </div>
            {filterBody}
          </div>
        </div>
      ) : null}
    </div>
  );
}
