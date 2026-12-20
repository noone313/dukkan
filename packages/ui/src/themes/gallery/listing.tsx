// FIX: gallery modular architecture - extracted Listing page
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { X } from 'lucide-react';
import type { ThemeListingProps } from '../types';
import { Reveal, cx } from '../shared';
import { ThemeButton } from '../../primitives';
import { ProductCard, galleryOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, facets, path, query, title }: ThemeListingProps) {
  const [filters, setFilters] = useState(false);
  const opts = galleryOptions(store);
  const masonry = opts.gridMode === 'masonry';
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
  const countFor = (id: string | null) =>
    id === null ? meta.total : (facets?.find((f) => f.categoryId === id)?.count ?? 0);
  return (
    <div className="px-6 pb-20 pt-16 md:px-12" data-grid-mode={opts.gridMode}>
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--st-border)] pb-8">
        <div className="max-w-xl">
          <p className="mb-3 text-[10px] tracking-[0.34em] uppercase text-[var(--st-muted)]">
            {t(locale, `${meta.total} قطعة`, `${meta.total} pieces`)}
          </p>
          <h1 className="font-[family-name:var(--st-font-display)] text-4xl leading-tight md:text-5xl">{title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <ThemeButton bare
            type="button"
            onClick={() => setFilters(true)}
            className="inline-flex h-11 items-center gap-2 border border-[var(--st-border)] px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-[var(--st-fg)]"
          >
            {t(locale, 'تصفية', 'Filter')}
          </ThemeButton>
          <div className="flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[var(--st-muted)]">
            {sortOptions.map((s) => (
              <Link
                key={s.value}
                href={href({ sort: s.value })}
                className={cx('px-1 py-2 transition-colors hover:text-[var(--st-fg)]', (query.sort ?? 'newest') === s.value && 'text-[var(--st-fg)] underline underline-offset-4')}
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {activeCategory ? (
        <div className="flex items-center gap-3 py-5 text-[11px] tracking-[0.18em] uppercase">
          <span>{locale === 'ar' ? activeCategory.nameAr : activeCategory.nameEn}</span>
          <Link href={href({ category: null })} className="text-[var(--st-accent)] hover:underline">
            {t(locale, 'إزالة', 'Clear')} ×
          </Link>
        </div>
      ) : null}

      {/* FIX: gridMode option - uniform grid (default) or masonry columns */}
      <div className={cx('pt-10', masonry ? 'columns-2 gap-5 md:columns-3' : 'grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3')}>
        {products.map((p, i) => (
          <Reveal key={p.id} delay={(i % 3) * 60} className={masonry ? 'mb-12 break-inside-avoid' : undefined}>
            <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
          </Reveal>
        ))}
      </div>

      {products.length === 0 ? (
        <p className="py-24 text-center text-[15px] text-[var(--st-muted)]">
          {t(locale, 'لا توجد قطع مطابقة.', 'No pieces match this view.')}
        </p>
      ) : null}

      {meta.totalPages > 1 ? (
        <div className="mt-16 flex items-center justify-center gap-8 text-[11px] tracking-[0.22em] uppercase">
          {meta.hasPrev ? (
            <Link href={href({ page: meta.page - 1 })} className="st-underline">{t(locale, 'السابق', 'Previous')}</Link>
          ) : (
            <span className="opacity-30">{t(locale, 'السابق', 'Previous')}</span>
          )}
          <span className="text-[var(--st-muted)]">{meta.page} / {meta.totalPages}</span>
          {meta.hasNext ? (
            <Link href={href({ page: meta.page + 1 })} className="st-underline">{t(locale, 'التالي', 'Next')}</Link>
          ) : (
            <span className="opacity-30">{t(locale, 'التالي', 'Next')}</span>
          )}
        </div>
      ) : null}

      <div
        className={cx(
          'fixed inset-y-0 end-0 z-50 w-full max-w-sm border-s border-[var(--st-border)] bg-[var(--st-card)] p-8 shadow-[var(--st-shadow)] transition-transform duration-500 ease-out',
          filters ? 'translate-x-0' : 'translate-x-full rtl:-translate-x-full',
        )}
        aria-hidden={!filters}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-[family-name:var(--st-font-display)] text-2xl">{t(locale, 'التصفية', 'Filter')}</h2>
          <ThemeButton bare type="button" onClick={() => setFilters(false)} className="grid size-10 place-items-center rounded-full border border-[var(--st-border)]" aria-label={t(locale, 'إغلاق', 'Close')}>
            <X className="size-4" strokeWidth={1.4} />
          </ThemeButton>
        </div>
        <div className="mt-8">
          <p className="mb-4 text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'الأقسام', 'Collections')}</p>
          <nav className="flex flex-col divide-y divide-[var(--st-border)]">
            <Link href={href({ category: null })} onClick={() => setFilters(false)} className={cx('flex items-center justify-between py-3 text-sm', !query.category && 'text-[var(--st-accent)]')}>
              {t(locale, 'كل القطع', 'All pieces')}
              <span className="text-[11px] text-[var(--st-muted)]">{countFor(null)}</span>
            </Link>
            {categories.map((c) => (
              <Link key={c.id} href={href({ category: c.slug })} onClick={() => setFilters(false)} className={cx('flex items-center justify-between py-3 text-sm', query.category === c.slug && 'text-[var(--st-accent)]')}>
                <span>{locale === 'ar' ? c.nameAr : c.nameEn}</span>
                <span className="text-[11px] text-[var(--st-muted)]">{countFor(c.id)}</span>
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-10">
          <p className="mb-4 text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'الترتيب', 'Sort')}</p>
          <nav className="flex flex-col gap-3 text-sm">
            {sortOptions.map((s) => (
              <Link key={s.value} href={href({ sort: s.value })} onClick={() => setFilters(false)} className={cx((query.sort ?? 'newest') === s.value && 'text-[var(--st-accent)]')}>
                {s.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      {filters ? (
        <ThemeButton bare type="button" aria-label={t(locale, 'إغلاق', 'Close')} onClick={() => setFilters(false)} className="fixed inset-0 z-40 bg-black/25" />
      ) : null}
    </div>
  );
}
