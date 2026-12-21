// bloom theme - listing: rounded toolbar, chip categories and a soft grid
'use client';

import Link from 'next/link';
import type { ThemeListingProps } from '../types';
import { cx } from '../shared';
import { ProductCard, bloomGrid, bloomOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, path, query, title, subtitle }: ThemeListingProps) {
  const opts = bloomOptions(store);
  const activeCategory = query.category ? categories.find((category) => category.slug === query.category) : null;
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
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-5" data-testid="bloom-listing" data-grid-columns={opts.gridColumns} data-card-round={opts.cardRound}>
      <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--st-muted)]" aria-label={t(locale, 'مسار التنقل', 'Breadcrumb')}>
        <Link href={base} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
        <span aria-hidden>·</span>
        <span className="text-[var(--st-fg)]">{title}</span>
      </nav>

      <div className="rounded-[24px] border border-[var(--st-border)] bg-[var(--st-card)] px-5 py-5 shadow-[var(--st-shadow)]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-[family-name:var(--st-font-display)] text-[26px] font-semibold tracking-tight md:text-[34px]">{title}</h1>
            <p className="mt-1 text-[12px] text-[var(--st-muted)]">
              {t(locale, `${meta.total} منتج`, `${meta.total} products`)}
              {subtitle ? ` · ${subtitle}` : ''}
            </p>
          </div>
          <label className="flex items-center gap-2 text-[12px] text-[var(--st-muted)]">
            <span className="hidden sm:inline">{t(locale, 'ترتيب', 'Sort')}</span>
            <select
              value={query.sort ?? 'newest'}
              onChange={(event) => {
                window.location.href = href({ sort: event.target.value, page: 1 });
              }}
              className="h-11 rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-3 text-[12px] text-[var(--st-fg)] sm:h-10"
              aria-label={t(locale, 'ترتيب المنتجات', 'Sort products')}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          <Link href={href({ category: null, page: 1 })} className={cx('inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-[12px] transition-colors', !activeCategory ? 'border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-primary-fg)]' : 'border-[var(--st-border)] hover:border-[var(--st-primary)]')}>
            {t(locale, 'الكل', 'All')}
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={href({ category: category.slug, page: 1 })}
              className={cx('inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-[12px] transition-colors', activeCategory?.id === category.id ? 'border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-primary-fg)]' : 'border-[var(--st-border)] hover:border-[var(--st-primary)]')}
            >
              {locale === 'ar' ? category.nameAr : category.nameEn}
            </Link>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="mt-4 rounded-[24px] border border-dashed border-[var(--st-border)] px-6 py-20 text-center">
          <p className="text-[14px] font-medium">{t(locale, 'لا نتائج مطابقة', 'No matching products')}</p>
          <Link href={path} className="mt-4 inline-flex min-h-10 items-center rounded-full bg-[var(--st-primary)] px-5 text-[12px] font-medium text-[var(--st-primary-fg)]">
            {t(locale, 'عرض كل المنتجات', 'View all products')}
          </Link>
        </div>
      ) : (
        <div className={`mt-4 grid gap-3 md:gap-4 ${bloomGrid(opts.gridColumns)}`} data-testid="bloom-grid">
          {products.map((product) => (
            <ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
          ))}
        </div>
      )}

      {meta.totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-2 text-[12px]">
          {meta.hasPrev ? <Link href={href({ page: meta.page - 1 })} className="inline-flex min-h-10 items-center rounded-full border border-[var(--st-border)] px-4 hover:border-[var(--st-primary)]">{t(locale, 'السابق', 'Previous')}</Link> : null}
          <span className="px-2 tabular-nums text-[var(--st-muted)]">{meta.page} / {meta.totalPages}</span>
          {meta.hasNext ? <Link href={href({ page: meta.page + 1 })} className="inline-flex min-h-10 items-center rounded-full border border-[var(--st-border)] px-4 hover:border-[var(--st-primary)]">{t(locale, 'التالي', 'Next')}</Link> : null}
        </div>
      ) : null}
    </div>
  );
}
