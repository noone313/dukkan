// FIX: boutique theme - listing page
'use client';

import Link from 'next/link';
import type { ThemeListingProps } from '../types';
import { Reveal, cx } from '../shared';
import { ProductCard, boutiqueOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, path, query, title }: ThemeListingProps) {
  const opts = boutiqueOptions(store);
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
      className="mx-auto max-w-7xl px-6 pb-24 pt-16 md:px-10"
      data-testid="boutique-listing"
      data-card-hover={opts.cardHover}
      data-show-quick-add={String(opts.showQuickAdd)}
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[var(--st-muted)]">
          {t(locale, `${meta.total} قطعة`, `${meta.total} pieces`)}
        </p>
        <h1 className="mt-5 font-[family-name:var(--st-font-display)] text-4xl leading-tight tracking-tight md:text-6xl">{title}</h1>
        <p className="mt-6 text-[14.5px] leading-8 text-[var(--st-muted)]">
          {t(locale, 'مجموعة صغيرة تتجدد بهدوء. اختر القطعة التي تشبهك.', 'A small collection, quietly renewed. Choose the piece that feels like you.')}
        </p>
      </div>

      <div className="mt-12 flex flex-col items-center gap-5">
        <nav className="flex flex-wrap justify-center gap-x-7 gap-y-3 text-[10.5px] tracking-[0.24em] uppercase">
          <Link href={href({ category: null, page: 1 })} className={cx('transition-colors hover:text-[var(--st-fg)]', !activeCategory ? 'text-[var(--st-fg)] underline underline-offset-4' : 'text-[var(--st-muted)]')}>
            {t(locale, 'الكل', 'All')}
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={href({ category: c.slug, page: 1 })}
              className={cx(
                'transition-colors hover:text-[var(--st-fg)]',
                activeCategory?.id === c.id ? 'text-[var(--st-fg)] underline underline-offset-4' : 'text-[var(--st-muted)]',
              )}
            >
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-5 text-[10px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
          {sortOptions.map((s) => (
            <Link
              key={s.value}
              href={href({ sort: s.value, page: 1 })}
              className={cx('transition-colors hover:text-[var(--st-fg)]', (query.sort ?? 'newest') === s.value && 'text-[var(--st-fg)] underline underline-offset-4')}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <p className="py-24 text-center text-[15px] text-[var(--st-muted)]">
          {t(locale, 'لا توجد قطع مطابقة.', 'No pieces match this view.')}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-x-5 gap-y-16 pt-16 md:grid-cols-3 md:gap-x-8">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 3) * 80}>
              <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
            </Reveal>
          ))}
        </div>
      )}

      {meta.totalPages > 1 ? (
        <div className="mt-20 flex items-center justify-center gap-10 text-[10.5px] tracking-[0.26em] uppercase">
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
    </div>
  );
}
