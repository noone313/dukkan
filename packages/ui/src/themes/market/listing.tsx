// FIX: market modular architecture - extracted Listing page
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronRight, Grid2X2, List, X } from 'lucide-react';
import type { ThemeListingProps } from '../types';
import {
  AddToCartButton,
  QuickViewButton,
  ThemedImage,
  bestProductHref,
  cx,
  discountPct,
  effectivePrice,
  money,
  pName,
} from '../shared';
import { ThemeButton } from '../../primitives';
import { ProductCard, marketOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, facets, path, query, title, subtitle }: ThemeListingProps) {
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [filters, setFilters] = useState(false);
  const opts = marketOptions(store);
  const compact = opts.gridDensity === 'compact';
  const countFor = (id: string | null) => (id === null ? meta.total : facets?.find((f) => f.categoryId === id)?.count ?? 0);
  const href = (next: { sort?: string; category?: string | null; page?: number }) => {
    const p = new URLSearchParams();
    if (query.q) p.set('q', query.q);
    if (next.sort ?? query.sort) p.set('sort', (next.sort ?? query.sort)!);
    const category = next.category === undefined ? query.category : next.category;
    if (category) p.set('category', category);
    if ((next.page ?? 1) > 1) p.set('page', String(next.page));
    const qs = p.toString();
    return qs ? `${path}?${qs}` : path;
  };
  const sortOptions = [
    { value: 'newest', label: t(locale, 'الأحدث', 'Newest') },
    { value: 'price_asc', label: t(locale, 'السعر تصاعدي', 'Price ascending') },
    { value: 'price_desc', label: t(locale, 'السعر تنازلي', 'Price descending') },
  ];
  const filterBody = (
    <>
      <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-3">
        <p className="text-[12px] font-semibold">{t(locale, 'القسم', 'Department')}</p>
        <Link href={href({ category: null })} className="text-[11px] text-[var(--st-primary)] hover:underline">{t(locale, 'الكل', 'All')}</Link>
      </div>
      <nav className="flex flex-col py-2 text-[13px]">
        {categories.map((c) => (
          <Link key={c.id} href={href({ category: c.slug })} className={cx('flex items-center justify-between rounded px-1.5 py-1.5 hover:bg-[var(--st-bg)]', query.category === c.slug && 'font-medium text-[var(--st-primary)]')}>
            <span>{locale === 'ar' ? c.nameAr : c.nameEn}</span>
            <span className="text-[11px] tabular-nums text-[var(--st-muted)]">{countFor(c.id)}</span>
          </Link>
        ))}
      </nav>
      <div className="border-t border-[var(--st-border)] pt-3">
        <p className="mb-2 text-[12px] font-semibold">{t(locale, 'الترتيب', 'Sort')}</p>
        <div className="flex flex-col gap-1.5 text-[12.5px]">
          {sortOptions.map((s) => (
            <Link key={s.value} href={href({ sort: s.value })} className={cx('rounded px-1.5 py-1 hover:bg-[var(--st-bg)]', (query.sort ?? 'newest') === s.value && 'font-medium text-[var(--st-primary)]')}>
              {s.label}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
  return (
    <div
      className="mx-auto max-w-7xl px-4 py-6"
      data-grid-density={opts.gridDensity}
      data-show-sidebar={String(opts.showSidebar)}
      data-show-discount-badge={String(opts.showDiscountBadge)}
    >
      <nav className="mb-4 flex items-center gap-2 text-[11.5px] text-[var(--st-muted)]">
        <Link href={base} className="hover:text-[var(--st-primary)]">{t(locale, 'الرئيسية', 'Home')}</Link>
        <ChevronRight className="size-3 rtl:rotate-180" />
        <span className="text-[var(--st-fg)]">{title}</span>
      </nav>
      <div className={cx('grid gap-6', opts.showSidebar ? 'lg:grid-cols-[232px_1fr]' : 'lg:grid-cols-1')}>
        {/* FIX: showSidebar option hides the filter sidebar (mobile filter sheet still works) */}
        {opts.showSidebar ? (
          <aside className="hidden lg:block" data-testid="market-sidebar">
            <div className="sticky top-[148px] rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4">{filterBody}</div>
          </aside>
        ) : null}
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-4 py-3">
            <h1 className="text-lg font-semibold">{title}</h1>
            <span className="text-[11.5px] text-[var(--st-muted)]">{t(locale, `${meta.total} منتج`, `${meta.total} products`)}</span>
            {subtitle ? <span className="hidden text-[11.5px] text-[var(--st-muted)] md:block">· {subtitle}</span> : null}
            <div className="ms-auto flex items-center gap-2">
              <ThemeButton bare type="button" onClick={() => setFilters(true)} className="inline-flex h-9 items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-3 text-[12px] lg:hidden">
                {t(locale, 'تصفية', 'Filter')}
              </ThemeButton>
              <label className="flex items-center gap-2 text-[12px] text-[var(--st-muted)]">
                <span className="hidden sm:inline">{t(locale, 'ترتيب', 'Sort')}</span>
                <select
                  value={query.sort ?? 'newest'}
                  onChange={(e) => {
                    window.location.href = href({ sort: e.target.value });
                  }}
                  className="h-9 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-2 text-[12px] text-[var(--st-fg)]"
                >
                  {sortOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </label>
              <div className="hidden items-center rounded-[var(--st-radius)] border border-[var(--st-border)] sm:flex">
                <ThemeButton bare type="button" onClick={() => setView('grid')} aria-label={t(locale, 'شبكة', 'Grid')} className={cx('grid size-9 place-items-center', view === 'grid' && 'bg-[var(--st-band)] text-[var(--st-primary)]')}>
                  <Grid2X2 className="size-4" />
                </ThemeButton>
                <ThemeButton bare type="button" onClick={() => setView('list')} aria-label={t(locale, 'قائمة', 'List')} className={cx('grid size-9 place-items-center', view === 'list' && 'bg-[var(--st-band)] text-[var(--st-primary)]')}>
                  <List className="size-4" />
                </ThemeButton>
              </div>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-6 py-16 text-center text-sm text-[var(--st-muted)]">
              {t(locale, 'لا توجد منتجات مطابقة.', 'No products match this view.')}
            </div>
          ) : view === 'grid' ? (
            /* FIX: gridDensity option - compact tightens grid gaps */
            <div className={cx('grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4', compact ? 'gap-2' : 'gap-3')}>
              {products.map((p) => (
                <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {products.map((p) => {
                const { current, original } = effectivePrice(p);
                const pct = discountPct(p);
                return (
                  <article key={p.id} className="flex gap-4 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3">
                    <Link href={bestProductHref(base, p)} className="w-28 shrink-0 overflow-hidden border border-[var(--st-border)] bg-[var(--st-bg)]">
                      <ThemedImage src={p.images[0]} alt={pName(p, locale)} className="aspect-square w-full" sizes="112px" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link href={bestProductHref(base, p)} className="text-[14px] font-medium hover:text-[var(--st-primary)]">{pName(p, locale)}</Link>
                      <p className="mt-0.5 text-[11px] text-[var(--st-muted)]">
                        {p.sku ? `SKU ${p.sku}` : t(locale, 'منتج', 'Product')} · {p.stock > 0 ? t(locale, `متوفر ${p.stock}`, `${p.stock} in stock`) : t(locale, 'نفد', 'Out of stock')}
                      </p>
                      <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                        <span className="text-[15px] font-semibold tabular-nums">{money(current, store.currency, locale)}</span>
                        {original ? <span className="text-[11.5px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span> : null}
                        {/* FIX: showDiscountBadge option also applies to list view */}
                        {pct && opts.showDiscountBadge ? <span data-testid="market-discount-badge" className="rounded-[2px] bg-[var(--st-accent)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--st-accent-fg)]">−{pct}%</span> : null}
                        <div className="ms-auto flex items-center gap-2">
                          <QuickViewButton slug={store.slug} locale={locale} product={p} base={base} currency={store.currency} className="h-8 rounded-[var(--st-radius)] border border-[var(--st-border)] px-3 text-[11.5px]" />
                          {p.stock > 0 ? (
                            <AddToCartButton slug={store.slug} productId={p.id} label={t(locale, 'أضف للسلة', 'Add to cart')} className="h-8 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-3 text-[11.5px] font-medium text-[var(--st-primary-fg)]" />
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {meta.totalPages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-2 text-[12px]">
              {meta.hasPrev ? (
                <Link href={href({ page: meta.page - 1 })} className="grid h-9 min-w-9 place-items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-2 hover:border-[var(--st-primary)]">
                  {t(locale, 'السابق', 'Prev')}
                </Link>
              ) : null}
              {Array.from({ length: Math.min(5, meta.totalPages) }, (_, i) => {
                const page = Math.max(1, Math.min(meta.totalPages - 4, meta.page - 2)) + i;
                if (page > meta.totalPages) return null;
                return (
                  <Link key={page} href={href({ page })} className={cx('grid size-9 place-items-center rounded-[var(--st-radius)] border', page === meta.page ? 'border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-primary-fg)]' : 'border-[var(--st-border)] hover:border-[var(--st-primary)]')}>
                    {page}
                  </Link>
                );
              })}
              {meta.hasNext ? (
                <Link href={href({ page: meta.page + 1 })} className="grid h-9 min-w-9 place-items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-2 hover:border-[var(--st-primary)]">
                  {t(locale, 'التالي', 'Next')}
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {filters ? (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <ThemeButton bare type="button" aria-label={t(locale, 'إغلاق', 'Close')} onClick={() => setFilters(false)} className="absolute inset-0 bg-black/35" />
          <div className="st-pop relative max-h-[82vh] w-full overflow-y-auto rounded-t-[12px] border border-[var(--st-border)] bg-[var(--st-card)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">{t(locale, 'تصفية النتائج', 'Filter results')}</h2>
              <ThemeButton bare type="button" onClick={() => setFilters(false)} className="grid size-8 place-items-center rounded-full border border-[var(--st-border)]" aria-label={t(locale, 'إغلاق', 'Close')}>
                <X className="size-4" />
              </ThemeButton>
            </div>
            {filterBody}
          </div>
        </div>
      ) : null}
    </div>
  );
}
