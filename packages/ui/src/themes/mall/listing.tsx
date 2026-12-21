// mall theme - listing: marketplace filter rail, dense grid, mobile filter sheet
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Filter, PackageSearch, X } from 'lucide-react';
import type { ThemeListingProps } from '../types';
import { cx } from '../shared';
import { ThemeButton } from '../../primitives';
import { ProductCard, mallGrid, mallOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, facets, path, query, title, subtitle }: ThemeListingProps) {
  const [filters, setFilters] = useState(false);
  const opts = mallOptions(store);
  const activeCategory = query.category ? categories.find((category) => category.slug === query.category) : null;
  const countFor = (id: string | null) => (id === null ? meta.total : (facets?.find((facet) => facet.categoryId === id)?.count ?? 0));
  const sortOptions = [
    { value: 'newest', label: t(locale, 'الأحدث', 'Newest') },
    { value: 'price_asc', label: t(locale, 'السعر تصاعدي', 'Price ascending') },
    { value: 'price_desc', label: t(locale, 'السعر تنازلي', 'Price descending') },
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
      <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-2.5">
        <p className="text-[13px] font-bold">{t(locale, 'الأقسام', 'Categories')}</p>
        <Link href={href({ category: null, page: 1 })} className="text-[11px] font-medium text-[var(--st-primary)] hover:underline">
          {t(locale, 'الكل', 'All')}
        </Link>
      </div>
      <nav className="flex flex-col py-2">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={href({ category: category.slug, page: 1 })}
            className={cx('flex min-h-10 items-center justify-between gap-2 rounded-[8px] px-2 text-[12.5px] transition-colors hover:bg-[var(--st-band)]', activeCategory?.id === category.id && 'bg-[var(--st-band)] font-semibold text-[var(--st-primary)]')}
          >
            <span className="truncate">{locale === 'ar' ? category.nameAr : category.nameEn}</span>
            <span className="text-[10.5px] tabular-nums text-[var(--st-muted)]">{countFor(category.id)}</span>
          </Link>
        ))}
      </nav>
      <div className="border-t border-[var(--st-border)] pt-3">
        <p className="mb-2 text-[13px] font-bold">{t(locale, 'الترتيب', 'Sort')}</p>
        <div className="flex flex-col gap-0.5">
          {sortOptions.map((option) => (
            <Link
              key={option.value}
              href={href({ sort: option.value, page: 1 })}
              className={cx('flex min-h-10 items-center gap-2 rounded-[8px] px-2 text-[12.5px] hover:bg-[var(--st-band)]', (query.sort ?? 'newest') === option.value && 'bg-[var(--st-band)] font-semibold text-[var(--st-primary)]')}
            >
              <span aria-hidden className={cx('size-2 rounded-full border', (query.sort ?? 'newest') === option.value ? 'border-[var(--st-primary)] bg-[var(--st-primary)]' : 'border-[var(--st-border)]')} />
              {option.label}
            </Link>
          ))}
        </div>
      </div>
      {query.q || query.category ? (
        <Link href={path} className="mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-[8px] border border-[var(--st-border)] text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
          {t(locale, 'مسح كل الفلاتر', 'Clear all filters')}
        </Link>
      ) : null}
    </>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-4" data-testid="mall-listing" data-grid-columns={opts.gridColumns} data-row-style={opts.rowStyle}>
      <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--st-muted)]" aria-label={t(locale, 'مسار التنقل', 'Breadcrumb')}>
        <Link href={base} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
        <span aria-hidden>/</span>
        <span className="text-[var(--st-fg)]">{title}</span>
      </nav>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-4 py-3">
        <h1 className="text-[18px] font-bold">{title}</h1>
        <span className="text-[11.5px] text-[var(--st-muted)]">
          {t(locale, `${meta.total} منتج`, `${meta.total} products`)}
          {subtitle ? ` · ${subtitle}` : ''}
        </span>
        <div className="ms-auto flex items-center gap-2">
          <ThemeButton bare type="button" onClick={() => setFilters(true)} className="inline-flex min-h-10 items-center gap-2 rounded-[8px] border border-[var(--st-border)] px-3 text-[12px] lg:hidden">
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
              className="h-11 rounded-[8px] border border-[var(--st-border)] bg-[var(--st-card)] px-2 text-[12px] text-[var(--st-fg)] sm:h-10"
              aria-label={t(locale, 'ترتيب المنتجات', 'Sort products')}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[232px_1fr]">
        <aside className="hidden lg:block" data-testid="mall-sidebar">
          <div className="sticky top-[160px] rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4">{filterBody}</div>
        </aside>

        <div className="min-w-0">
          {products.length === 0 ? (
            <div className="flex flex-col items-center rounded-[var(--st-radius)] border border-dashed border-[var(--st-border)] bg-[var(--st-card)] px-6 py-20 text-center">
              <PackageSearch className="size-10 text-[var(--st-muted)]" aria-hidden />
              <p className="mt-4 text-[15px] font-bold">{t(locale, 'لا نتائج مطابقة', 'No matching products')}</p>
              <p className="mt-1 text-[12.5px] text-[var(--st-muted)]">{t(locale, 'جرّب بحثاً آخر أو تصفح كل الأقسام.', 'Try another search or browse all categories.')}</p>
              <Link href={path} className="mt-5 inline-flex min-h-11 items-center rounded-[8px] bg-[var(--st-primary)] px-5 text-[12.5px] font-medium text-[var(--st-primary-fg)]">
                {t(locale, 'عرض كل المنتجات', 'View all products')}
              </Link>
            </div>
          ) : (
            <div className={`grid gap-2.5 ${mallGrid(opts.gridColumns)}`} data-testid="mall-grid">
              {products.map((product) => (
                <ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
              ))}
            </div>
          )}

          {meta.totalPages > 1 ? (
            <div className="mt-7 flex items-center justify-center gap-1.5 text-[12px]">
              {meta.hasPrev ? (
                <Link href={href({ page: meta.page - 1 })} className="grid h-10 min-w-10 place-items-center rounded-[8px] border border-[var(--st-border)] bg-[var(--st-card)] px-2 hover:border-[var(--st-primary)]" aria-label={t(locale, 'السابق', 'Previous')}>
                  <ChevronRight className="size-4 rtl:hidden" aria-hidden />
                  <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
                </Link>
              ) : null}
              {Array.from({ length: Math.min(5, meta.totalPages) }, (_, index) => {
                const page = Math.max(1, Math.min(meta.totalPages - 4, meta.page - 2)) + index;
                if (page > meta.totalPages) return null;
                return (
                  <Link key={page} href={href({ page })} className={cx('grid size-10 place-items-center rounded-[8px] border tabular-nums', page === meta.page ? 'border-[var(--st-primary)] bg-[var(--st-primary)] font-bold text-[var(--st-primary-fg)]' : 'border-[var(--st-border)] bg-[var(--st-card)] hover:border-[var(--st-primary)]')}>
                    {page}
                  </Link>
                );
              })}
              {meta.hasNext ? (
                <Link href={href({ page: meta.page + 1 })} className="grid h-10 min-w-10 place-items-center rounded-[8px] border border-[var(--st-border)] bg-[var(--st-card)] px-2 hover:border-[var(--st-primary)]" aria-label={t(locale, 'التالي', 'Next')}>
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
          <ThemeButton bare type="button" aria-label={t(locale, 'إغلاق', 'Close')} onClick={() => setFilters(false)} className="absolute inset-0 bg-black/35" />
          <div className="st-pop relative max-h-[82vh] w-full overflow-y-auto rounded-t-[14px] border border-[var(--st-border)] bg-[var(--st-card)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-bold">{t(locale, 'تصفية النتائج', 'Filter results')}</h2>
              <ThemeButton bare type="button" onClick={() => setFilters(false)} className="grid size-11 place-items-center rounded-full border border-[var(--st-border)]" aria-label={t(locale, 'إغلاق', 'Close')}>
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
