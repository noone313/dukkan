// oasis theme - listing: centered light title, quiet filter rail, hairline product table
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Filter, PackageSearch, Search, X } from 'lucide-react';
import type { ThemeListingProps } from '../types';
import { cx } from '../shared';
import { useTheme } from '../shared/theme-context';
import { ThemeButton, ThemeInput } from '../../primitives';
import { ProductCard, oasisGrid, oasisGridFrame, oasisOptions } from './home';

export function Listing({ store, locale, base, categories, products, meta, facets, path, query, title, subtitle }: ThemeListingProps) {
  const { t } = useTheme();
  const [filters, setFilters] = useState(false);
  const opts = oasisOptions(store);
  const activeCategory = query.category ? categories.find((category) => category.slug === query.category) : null;
  const countFor = (id: string | null) =>
    id === null ? meta.total : (facets?.find((facet) => facet.categoryId === id)?.count ?? 0);
  const sortOptions = [
    { value: 'newest', label: t('storefront.sort.newest') },
    { value: 'price_asc', label: t('storefront.sort.priceAsc') },
    { value: 'price_desc', label: t('storefront.sort.priceDesc') },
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
  const filterBody = (
    <>
      <form action={path} className="border-b border-[var(--st-border)] pb-4">
        {query.category ? <input type="hidden" name="category" value={query.category} /> : null}
        <label className="flex h-11 items-center gap-2 rounded-[4px] border border-[var(--st-border)] px-3 focus-within:border-[var(--st-primary)]">
          <Search className="size-4 shrink-0 text-[var(--st-muted)]" aria-hidden />
          <ThemeInput
            bare
            name="q"
            defaultValue={query.q ?? ''}
            placeholder={t('theme.oasis.search.shortPlaceholder')}
            className="h-10 w-full bg-transparent text-[13px] outline-none"
            aria-label={t('storefront.search.search')}
          />
        </label>
      </form>
      <div className="flex items-center justify-between border-b border-[var(--st-border)] py-3">
        <p className="text-[13px] font-medium">{t('storefront.header.categories')}</p>
        <Link href={href({ category: null, page: 1 })} className="text-[11px] font-medium text-[var(--st-primary)] hover:underline">
          {t('storefront.categories.all')}
        </Link>
      </div>
      <nav className="flex flex-col py-1">
        {categories.map((category) => {
          const active = activeCategory?.id === category.id;
          return (
            <Link
              key={category.id}
              href={href({ category: category.slug, page: 1 })}
              className="group flex min-h-10 items-center gap-2.5 rounded-[4px] px-1 text-[12.5px] transition-colors hover:text-[var(--st-primary)]"
            >
              <span
                aria-hidden
                className={cx(
                  'grid size-4 place-items-center rounded-[3px] border',
                  active ? 'border-[var(--st-primary)] bg-[var(--st-primary)]' : 'border-[var(--st-border)] group-hover:border-[var(--st-primary)]',
                )}
              >
                {active ? <span className="size-1.5 rounded-[1px] bg-[var(--st-primary-fg)]" /> : null}
              </span>
              <span className="flex-1 truncate">{locale === 'ar' ? category.nameAr : category.nameEn}</span>
              <span className="text-[10.5px] tabular-nums text-[var(--st-muted)]">{countFor(category.id)}</span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-[var(--st-border)] pt-3">
        <p className="mb-2 text-[13px] font-medium">{t('storefront.sort.sort')}</p>
        <div className="flex flex-col gap-0.5">
          {sortOptions.map((option) => (
            <Link
              key={option.value}
              href={href({ sort: option.value, page: 1 })}
              className={cx(
                'flex min-h-10 items-center gap-2.5 rounded-[4px] px-1 text-[12.5px] transition-colors hover:text-[var(--st-primary)]',
                (query.sort ?? 'newest') === option.value && 'font-medium text-[var(--st-primary)]',
              )}
            >
              <span
                aria-hidden
                className={cx(
                  'grid size-4 place-items-center rounded-full border',
                  (query.sort ?? 'newest') === option.value ? 'border-[var(--st-primary)]' : 'border-[var(--st-border)]',
                )}
              >
                {(query.sort ?? 'newest') === option.value ? <span className="size-1.5 rounded-full bg-[var(--st-primary)]" /> : null}
              </span>
              {option.label}
            </Link>
          ))}
        </div>
      </div>
      {query.q || query.category ? (
        <Link
          href={path}
          className="mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-[4px] border border-[var(--st-border)] text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]"
        >
          {t('storefront.filters.clearAll')}
        </Link>
      ) : null}
    </>
  );

  return (
    <div
      className="mx-auto max-w-7xl px-4 pb-16 pt-6"
      data-testid="oasis-listing"
      data-grid-columns={opts.gridColumns}
      data-grid-style={opts.gridStyle}
      data-show-filters={String(opts.showFilters)}
    >
      <header className="pb-6 text-center">
        <h1 className="font-[family-name:var(--st-font-display)] text-[30px] font-light tracking-tight md:text-[44px]">{title}</h1>
        <p className="mt-2 text-[12px] text-[var(--st-muted)]">
          {t('storefront.messages.countProducts', { count: meta.total })}
          {subtitle ? ` · ${subtitle}` : ''}
        </p>
      </header>

      <div className={cx('grid gap-6', opts.showFilters ? 'lg:grid-cols-[232px_1fr]' : 'lg:grid-cols-1')}>
        {opts.showFilters ? (
          <aside className="hidden lg:block" data-testid="oasis-sidebar">
            <div className="sticky top-[100px] rounded-[12px] border border-[var(--st-border)] p-4">{filterBody}</div>
          </aside>
        ) : null}

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <ThemeButton
              bare
              type="button"
              onClick={() => setFilters(true)}
              className={`inline-flex min-h-11 items-center gap-2 border border-[var(--st-border)] px-4 text-[12px] lg:hidden`}
            >
              <Filter className="size-4" aria-hidden />
              {t('storefront.filters.filter')}
            </ThemeButton>
            <label className="ms-auto flex items-center gap-2 text-[12px] text-[var(--st-muted)]">
              <span className="hidden sm:inline">{t('theme.oasis.listing.sortLabel')}</span>
              <select
                value={query.sort ?? 'newest'}
                onChange={(event) => {
                  window.location.href = href({ sort: event.target.value, page: 1 });
                }}
                className={`h-11 border border-[var(--st-border)] bg-[var(--st-card)] px-2 text-[12px] text-[var(--st-fg)]`}
                aria-label={t('storefront.sort.sortProducts')}
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {query.q || activeCategory ? (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {query.q ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--st-border)] px-3 py-1 text-[11.5px]">
                  {t('storefront.search.searchPrefix')} {query.q}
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

          {products.length === 0 ? (
            <div className="flex flex-col items-center rounded-[12px] border border-dashed border-[var(--st-border)] px-6 py-20 text-center">
              <PackageSearch className="size-10 text-[var(--st-muted)]" aria-hidden />
              <p className="mt-4 text-[15px] font-medium">{t('storefront.messages.noMatchingProducts')}</p>
              <p className="mt-1 max-w-sm text-[12.5px] leading-6 text-[var(--st-muted)]">
                {t('storefront.messages.tryAnotherSearch')}
              </p>
              <Link
                href={path}
                className={`mt-5 inline-flex min-h-11 items-center bg-[var(--st-primary)] px-5 text-[12.5px] font-medium text-[var(--st-primary-fg)]`}
              >
                {t('storefront.messages.viewAllProducts')}
              </Link>
            </div>
          ) : (
            <div className={`grid ${oasisGrid(opts.gridColumns)} ${oasisGridFrame(opts.gridStyle)}`} data-testid="oasis-grid">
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
                <Link href={href({ page: meta.page - 1 })} className="grid h-10 min-w-10 place-items-center rounded-[4px] border border-[var(--st-border)] px-2 hover:border-[var(--st-primary)]" aria-label={t('storefront.nav.previous')}>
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
                      'grid size-10 place-items-center rounded-[4px] border tabular-nums',
                      page === meta.page
                        ? 'border-[var(--st-primary)] bg-[var(--st-primary)] font-medium text-[var(--st-primary-fg)]'
                        : 'border-[var(--st-border)] hover:border-[var(--st-primary)]',
                    )}
                  >
                    {page}
                  </Link>
                );
              })}
              {meta.hasNext ? (
                <Link href={href({ page: meta.page + 1 })} className="grid h-10 min-w-10 place-items-center rounded-[4px] border border-[var(--st-border)] px-2 hover:border-[var(--st-primary)]" aria-label={t('storefront.nav.next')}>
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
            aria-label={t('storefront.general.close')}
            onClick={() => setFilters(false)}
            className="absolute inset-0 bg-black/35"
          />
          <div className="st-pop relative max-h-[82vh] w-full overflow-y-auto rounded-t-[14px] border border-[var(--st-border)] bg-[var(--st-card)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-medium">{t('storefront.filters.filterResults')}</h2>
              <ThemeButton
                bare
                type="button"
                onClick={() => setFilters(false)}
                className="grid size-11 place-items-center rounded-full border border-[var(--st-border)]"
                aria-label={t('storefront.general.close')}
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
