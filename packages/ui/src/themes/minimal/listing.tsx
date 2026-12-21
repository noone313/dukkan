// FIX: minimal theme - listing page
'use client';

import Link from 'next/link';
import type { ThemeListingProps } from '../types';
import { cx } from '../shared';
import { ProductCard, minimalGridClass, minimalOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, path, query, title }: ThemeListingProps) {
  const opts = minimalOptions(store);
  const activeCategory = query.category ? categories.find((c) => c.slug === query.category) : null;
  const sortOptions = [
    { value: 'newest', label: t(locale, 'الأحدث', 'Newest') },
    { value: 'price_asc', label: t(locale, 'الأقل سعرًا', 'Price · low to high') },
    { value: 'price_desc', label: t(locale, 'الأعلى سعرًا', 'Price · high to low') },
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
      className="mx-auto max-w-6xl px-5 pb-16 pt-8"
      data-testid="minimal-listing"
      data-grid-columns={opts.gridColumns}
      data-show-sku={String(opts.showSku)}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--st-border)] pb-5">
        <div>
          <p className="text-[11px] tracking-[0.14em] text-[var(--st-muted)] uppercase">
            {t(locale, `${meta.total} منتج`, `${meta.total} products`)}
          </p>
          <h1 className="mt-2 font-[family-name:var(--st-font-display)] text-2xl font-medium tracking-tight md:text-3xl">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-[var(--st-muted)]">
          {sortOptions.map((s) => (
            <Link
              key={s.value}
              href={href({ sort: s.value, page: 1 })}
              className={cx(
                'inline-flex min-h-7 items-center underline-offset-4 hover:text-[var(--st-fg)] hover:underline',
                (query.sort ?? 'newest') === s.value && 'text-[var(--st-fg)] underline',
              )}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      <nav className="flex flex-wrap gap-x-6 gap-y-1 py-4 text-[12px] text-[var(--st-muted)]" aria-label={t(locale, 'الأقسام', 'Categories')}>
        <Link
          href={href({ category: null, page: 1 })}
          className={cx('inline-flex min-h-7 items-center underline-offset-4 hover:text-[var(--st-fg)] hover:underline', !activeCategory && 'text-[var(--st-fg)] underline')}
        >
          {t(locale, 'الكل', 'All')}
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={href({ category: c.slug, page: 1 })}
            className={cx(
              'inline-flex min-h-7 items-center underline-offset-4 hover:text-[var(--st-fg)] hover:underline',
              activeCategory?.id === c.id && 'text-[var(--st-fg)] underline',
            )}
          >
            {locale === 'ar' ? c.nameAr : c.nameEn}
          </Link>
        ))}
      </nav>

      {products.length === 0 ? (
        <p className="py-20 text-center text-[13px] text-[var(--st-muted)]">
          {t(locale, 'لا توجد منتجات مطابقة.', 'No products match this view.')}
        </p>
      ) : (
        <div className={`grid gap-x-4 gap-y-10 pt-4 md:gap-x-6 ${minimalGridClass(opts.gridColumns)}`} data-testid="minimal-grid">
          {products.map((p) => (
            <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
          ))}
        </div>
      )}

      {meta.totalPages > 1 ? (
        <div className="mt-12 flex items-center justify-center gap-8 text-[12px] text-[var(--st-muted)]">
          {meta.hasPrev ? (
            <Link href={href({ page: meta.page - 1 })} className="inline-flex min-h-7 items-center underline-offset-4 hover:text-[var(--st-fg)] hover:underline">
              {t(locale, 'السابق', 'Previous')}
            </Link>
          ) : (
            <span className="opacity-40">{t(locale, 'السابق', 'Previous')}</span>
          )}
          <span className="tabular-nums">{meta.page} / {meta.totalPages}</span>
          {meta.hasNext ? (
            <Link href={href({ page: meta.page + 1 })} className="inline-flex min-h-7 items-center underline-offset-4 hover:text-[var(--st-fg)] hover:underline">
              {t(locale, 'التالي', 'Next')}
            </Link>
          ) : (
            <span className="opacity-40">{t(locale, 'التالي', 'Next')}</span>
          )}
        </div>
      ) : null}
    </div>
  );
}
