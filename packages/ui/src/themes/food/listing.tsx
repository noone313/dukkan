// FIX: food theme - listing page (menu grid/list + category tabs + price style)
'use client';

import Link from 'next/link';
import type { ThemeListingProps } from '../types';
import { cx } from '../shared';
import { ProductCard, foodGridClass, foodOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, path, query, title }: ThemeListingProps) {
  const opts = foodOptions(store);
  const activeCategory = query.category ? categories.find((c) => c.slug === query.category) : null;
  const sortOptions = [
    { value: 'newest', label: t(locale, 'الأحدث', 'Newest') },
    { value: 'price_asc', label: t(locale, 'الأقل سعرًا', 'Price low-high') },
    { value: 'price_desc', label: t(locale, 'الأعلى سعرًا', 'Price high-low') },
  ];
  const href = (next: { sort?: string; category?: string | null; page?: number }) => {
    const p = new URLSearchParams();
    const sort = next.sort ?? query.sort;
    const category = next.category === undefined ? query.category : next.category;
    const page = next.page ?? 1;
    if (query.q) p.set('q', query.q);
    if (sort) p.set('sort', sort);
    if (category) p.set('category', category);
    if (page > 1) p.set('page', String(page));
    const qs = p.toString();
    return qs ? `${path}?${qs}` : path;
  };
  return (
    <div
      className="mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-6"
      data-testid="food-listing"
      data-menu-layout={opts.menuLayout}
      data-price-style={opts.priceStyle}
      data-show-category-tabs={String(opts.showCategoryTabs)}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--st-border)] pb-5">
        <div>
          <p className="text-[12px] font-bold text-[var(--st-primary)]">
            {t(locale, `${meta.total} طبق`, `${meta.total} dishes`)}
          </p>
          <h1 className="mt-1 font-[family-name:var(--st-font-display)] text-3xl font-extrabold leading-tight tracking-tight text-[var(--st-fg)] md:text-4xl">
            {title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {sortOptions.map((s) => (
            <Link
              key={s.value}
              href={href({ sort: s.value, page: 1 })}
              className={cx(
                'inline-flex min-h-10 items-center rounded-full px-4 text-[12px] font-bold transition-colors',
                (query.sort ?? 'newest') === s.value
                  ? 'bg-[var(--st-primary)] text-[var(--st-primary-fg)]'
                  : 'bg-[var(--st-card)] text-[var(--st-fg)] hover:bg-[var(--st-band)]',
              )}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      {opts.showCategoryTabs ? (
        <nav
          className="st-no-scrollbar flex gap-2 overflow-x-auto py-4"
          data-testid="food-category-tabs"
          aria-label={t(locale, 'الأقسام', 'Categories')}
        >
          <Link
            href={href({ category: null, page: 1 })}
            className={cx(
              'inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-[13px] font-semibold transition-colors',
              !activeCategory
                ? 'border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-primary-fg)]'
                : 'border-[var(--st-border)] bg-[var(--st-card)] hover:border-[var(--st-primary)]',
            )}
          >
            {t(locale, 'الكل', 'All')}
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={href({ category: c.slug, page: 1 })}
              className={cx(
                'inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-[13px] font-semibold transition-colors',
                activeCategory?.id === c.id
                  ? 'border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-primary-fg)]'
                  : 'border-[var(--st-border)] bg-[var(--st-card)] hover:border-[var(--st-primary)]',
              )}
            >
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </Link>
          ))}
        </nav>
      ) : (
        <div className="py-2" />
      )}

      {products.length === 0 ? (
        <p className="rounded-[calc(var(--st-radius)*1.5)] border border-dashed border-[var(--st-border)] bg-[var(--st-card)] px-6 py-20 text-center text-[15px] font-semibold text-[var(--st-muted)]">
          {t(locale, 'لا توجد منتجات مطابقة.', 'No products match this view.')}
        </p>
      ) : (
        <div className={`grid gap-4 md:gap-5 ${foodGridClass(opts.menuLayout)}`} data-testid="food-grid">
          {products.map((p) => (
            <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
          ))}
        </div>
      )}

      {meta.totalPages > 1 ? (
        <div className="mt-12 flex items-center justify-center gap-4 text-[13px] font-bold">
          {meta.hasPrev ? (
            <Link href={href({ page: meta.page - 1 })} className="inline-flex min-h-10 items-center rounded-full bg-[var(--st-primary)] px-5 text-[var(--st-primary-fg)]">
              {t(locale, 'السابق', 'Previous')}
            </Link>
          ) : (
            <span className="inline-flex min-h-10 items-center rounded-full bg-[var(--st-band)] px-5 opacity-40">{t(locale, 'السابق', 'Previous')}</span>
          )}
          <span className="tabular-nums">{meta.page} / {meta.totalPages}</span>
          {meta.hasNext ? (
            <Link href={href({ page: meta.page + 1 })} className="inline-flex min-h-10 items-center rounded-full bg-[var(--st-primary)] px-5 text-[var(--st-primary-fg)]">
              {t(locale, 'التالي', 'Next')}
            </Link>
          ) : (
            <span className="inline-flex min-h-10 items-center rounded-full bg-[var(--st-band)] px-5 opacity-40">{t(locale, 'التالي', 'Next')}</span>
          )}
        </div>
      ) : null}
    </div>
  );
}
