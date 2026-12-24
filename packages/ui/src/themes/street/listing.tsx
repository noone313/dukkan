// FIX: street theme - listing page
'use client';

import Link from 'next/link';
import type { ThemeListingProps } from '../types';
import { cx } from '../shared';
import { useTheme } from '../shared/theme-context';
import { ProductCard, streetGridClass, streetOptions } from './home';

export function Listing({ store, locale, base, categories, products, meta, path, query, title }: ThemeListingProps) {
  const { t } = useTheme();
  const opts = streetOptions(store);
  const activeCategory = query.category ? categories.find((c) => c.slug === query.category) : null;
  const sortOptions = [
    { value: 'newest', label: t('storefront.sort.newest') },
    { value: 'price_asc', label: t('theme.street.listing.sortPriceAsc') },
    { value: 'price_desc', label: t('theme.street.listing.sortPriceDesc') },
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
      className="mx-auto max-w-[1400px] px-4 pb-20 pt-8 md:px-8"
      data-testid="street-listing"
      data-grid-columns={opts.gridColumns}
      data-badge-style={opts.badgeStyle}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--st-primary)] pb-5">
        <div>
          <p className="text-[12px] font-extrabold uppercase text-[var(--st-muted)]">
            {t('storefront.messages.countProducts', { count: meta.total })}
          </p>
          <h1 className="mt-2 font-[family-name:var(--st-font-display)] text-5xl font-black uppercase leading-[0.9] tracking-[-0.04em] md:text-7xl">
            {title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {sortOptions.map((s) => (
            <Link
              key={s.value}
              href={href({ sort: s.value, page: 1 })}
              className={cx(
                'inline-flex min-h-10 items-center border-2 px-3 text-[11px] font-extrabold uppercase transition-colors',
                (query.sort ?? 'newest') === s.value
                  ? 'border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-primary-fg)]'
                  : 'border-[var(--st-primary)] bg-[var(--st-card)] hover:bg-[var(--st-band)]',
              )}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      <nav className="flex flex-wrap gap-2 py-5" aria-label={t('storefront.header.categories')}>
        <Link
          href={href({ category: null, page: 1 })}
          className={cx(
            'inline-flex min-h-10 items-center border-2 border-[var(--st-primary)] px-4 text-[12px] font-extrabold uppercase',
            !activeCategory ? 'bg-[var(--st-accent)] text-[var(--st-accent-fg)]' : 'bg-[var(--st-card)] hover:bg-[var(--st-band)]',
          )}
        >
          {t('storefront.categories.all')}
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={href({ category: c.slug, page: 1 })}
            className={cx(
              'inline-flex min-h-10 items-center border-2 border-[var(--st-primary)] px-4 text-[12px] font-extrabold uppercase',
              activeCategory?.id === c.id ? 'bg-[var(--st-accent)] text-[var(--st-accent-fg)]' : 'bg-[var(--st-card)] hover:bg-[var(--st-band)]',
            )}
          >
            {locale === 'ar' ? c.nameAr : c.nameEn}
          </Link>
        ))}
      </nav>

      {products.length === 0 ? (
        <p className="border-2 border-dashed border-[var(--st-primary)] px-6 py-20 text-center text-base font-bold text-[var(--st-muted)]">
          {t('theme.street.listing.empty')}
        </p>
      ) : (
        <div className={`grid gap-4 md:gap-5 ${streetGridClass(opts.gridColumns)}`} data-testid="street-grid">
          {products.map((p) => (
            <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
          ))}
        </div>
      )}

      {meta.totalPages > 1 ? (
        <div className="mt-12 flex items-center justify-center gap-4 text-[12px] font-extrabold uppercase">
          {meta.hasPrev ? (
            <Link href={href({ page: meta.page - 1 })} className="inline-flex min-h-10 items-center border-2 border-[var(--st-primary)] px-4 hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)]">
              {t('storefront.nav.previous')}
            </Link>
          ) : (
            <span className="inline-flex min-h-10 items-center border-2 border-[var(--st-border)] px-4 opacity-40">{t('storefront.nav.previous')}</span>
          )}
          <span className="tabular-nums">{meta.page} / {meta.totalPages}</span>
          {meta.hasNext ? (
            <Link href={href({ page: meta.page + 1 })} className="inline-flex min-h-10 items-center border-2 border-[var(--st-primary)] px-4 hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)]">
              {t('storefront.nav.next')}
            </Link>
          ) : (
            <span className="inline-flex min-h-10 items-center border-2 border-[var(--st-border)] px-4 opacity-40">{t('storefront.nav.next')}</span>
          )}
        </div>
      ) : null}
    </div>
  );
}
