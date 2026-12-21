// mono theme - listing: a quiet catalogue index with sort and pagination
'use client';

import Link from 'next/link';
import type { ThemeListingProps } from '../types';
import { cx } from '../shared';
import { ProductCard, monoGrid, monoOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, path, query, title, subtitle }: ThemeListingProps) {
  const opts = monoOptions(store);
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
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6" data-testid="mono-listing" data-grid-columns={opts.gridColumns} data-image-ratio={opts.imageRatio}>
      <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-[10.5px] uppercase tracking-[0.12em] text-[var(--st-muted)]" aria-label={t(locale, 'مسار التنقل', 'Breadcrumb')}>
        <Link href={base} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
        <span aria-hidden>/</span>
        {activeCategory ? (
          <>
            <Link href={href({ category: null })} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">
              {locale === 'ar' ? activeCategory.nameAr : activeCategory.nameEn}
            </Link>
            <span aria-hidden>/</span>
          </>
        ) : null}
        <span className="text-[var(--st-fg)]">{title}</span>
      </nav>

      <div className="border-b border-[var(--st-border)] pb-5">
        <h1 className="font-[family-name:var(--st-font-display)] text-[30px] font-light tracking-tight md:text-[44px]">{title}</h1>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] uppercase tracking-[0.1em] text-[var(--st-muted)]">
          <span>
            {t(locale, `${meta.total} منتج`, `${meta.total} products`)}
            {subtitle ? ` · ${subtitle}` : ''}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            {sortOptions.map((option) => (
              <Link
                key={option.value}
                href={href({ sort: option.value, page: 1 })}
                className={cx('inline-flex min-h-7 items-center underline-offset-4 hover:text-[var(--st-fg)] hover:underline', (query.sort ?? 'newest') === option.value && 'text-[var(--st-fg)] underline')}
              >
                {option.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <nav className="flex flex-wrap gap-x-5 gap-y-1 py-4 text-[11px] uppercase tracking-[0.1em] text-[var(--st-muted)]" aria-label={t(locale, 'الأقسام', 'Categories')}>
        <Link href={href({ category: null, page: 1 })} className={cx('inline-flex min-h-7 items-center hover:text-[var(--st-fg)]', !activeCategory && 'text-[var(--st-fg)] underline underline-offset-4')}>
          {t(locale, 'الكل', 'All')}
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={href({ category: category.slug, page: 1 })}
            className={cx('inline-flex min-h-7 items-center hover:text-[var(--st-fg)]', activeCategory?.id === category.id && 'text-[var(--st-fg)] underline underline-offset-4')}
          >
            {locale === 'ar' ? category.nameAr : category.nameEn}
          </Link>
        ))}
      </nav>

      {products.length === 0 ? (
        <div className="border-t border-[var(--st-border)] py-24 text-center">
          <p className="text-[14px]">{t(locale, 'لا توجد منتجات مطابقة.', 'No products match this view.')}</p>
          <Link href={path} className="mt-4 inline-flex min-h-10 items-center text-[11px] uppercase tracking-[0.12em] underline underline-offset-4">
            {t(locale, 'عرض كل المنتجات', 'View all products')}
          </Link>
        </div>
      ) : (
        <div className={`grid gap-x-4 gap-y-10 pt-4 md:gap-x-6 ${monoGrid(opts.gridColumns)}`} data-testid="mono-grid">
          {products.map((product) => (
            <ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
          ))}
        </div>
      )}

      {meta.totalPages > 1 ? (
        <div className="mt-12 flex items-center justify-center gap-6 text-[11px] uppercase tracking-[0.1em] text-[var(--st-muted)]">
          {meta.hasPrev ? <Link href={href({ page: meta.page - 1 })} className="inline-flex min-h-8 items-center hover:text-[var(--st-fg)]">{t(locale, 'السابق', 'Previous')}</Link> : <span className="opacity-35">{t(locale, 'السابق', 'Previous')}</span>}
          <span className="tabular-nums">{meta.page} / {meta.totalPages}</span>
          {meta.hasNext ? <Link href={href({ page: meta.page + 1 })} className="inline-flex min-h-8 items-center hover:text-[var(--st-fg)]">{t(locale, 'التالي', 'Next')}</Link> : <span className="opacity-35">{t(locale, 'التالي', 'Next')}</span>}
        </div>
      ) : null}
    </div>
  );
}
