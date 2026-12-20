// FIX: journal modular architecture - extracted Listing page with layoutStyle option
'use client';

import Link from 'next/link';
import type { ThemeListingProps } from '../types';
import { Reveal, ThemedImage, bestProductHref, cx, effectivePrice, money, pName } from '../shared';
import { ProductCard, journalOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function Listing({ store, locale, base, categories, products, meta, path, query, title }: ThemeListingProps) {
  const opts = journalOptions(store);
  const sortOptions = [
    { value: 'newest', label: t(locale, 'الأحدث', 'Latest') },
    { value: 'price_asc', label: t(locale, 'السعر تصاعدي', 'Price ↑') },
    { value: 'price_desc', label: t(locale, 'السعر تنازلي', 'Price ↓') },
  ];
  const href = (page: number) => {
    const p = new URLSearchParams();
    if (query.q) p.set('q', query.q);
    if (query.sort) p.set('sort', query.sort);
    if (query.category) p.set('category', query.category);
    if (page > 1) p.set('page', String(page));
    const qs = p.toString();
    return qs ? `${path}?${qs}` : path;
  };
  const sortHref = (sort: string) => {
    const p = new URLSearchParams();
    if (query.q) p.set('q', query.q);
    if (query.category) p.set('category', query.category);
    p.set('sort', sort);
    return `${path}?${p.toString()}`;
  };
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-12" data-layout-style={opts.layoutStyle}>
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-[10px] tracking-[0.32em] uppercase text-[var(--st-muted)]">
          {t(locale, `${meta.total} قطعة في الأرشيف`, `${meta.total} pieces in the archive`)}
        </p>
        <h1 className="mt-4 font-[family-name:var(--st-font-display)] text-4xl leading-tight md:text-5xl">{title}</h1>
        <p className="mt-5 text-[15px] leading-8 text-[var(--st-muted)]">
          {t(locale, 'كل قطعة هنا مختارة لسبب: مادة، وصفة، أو حكاية تستحق أن تُروى. خذ وقتك في هذا الفصل.', 'Everything here is chosen for a reason — a material, a recipe, or a story worth telling. Take your time with this chapter.')}
        </p>
        <div className="mt-7 flex items-center justify-center gap-5 text-[10.5px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
          {sortOptions.map((s) => (
            <Link key={s.value} href={sortHref(s.value)} className={cx('hover:text-[var(--st-fg)]', (query.sort ?? 'newest') === s.value && 'text-[var(--st-fg)] underline underline-offset-4')}>
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <p className="py-24 text-center text-[15px] text-[var(--st-muted)]">{t(locale, 'لا قطع في هذا الفصل بعد.', 'No pieces in this chapter yet.')}</p>
      ) : opts.layoutStyle === 'list' ? (
        /* FIX: layoutStyle=list - compact index rows instead of the editorial lead + staggered grid */
        <div className="mt-14 divide-y divide-[var(--st-border)] border-y border-[var(--st-border)]" data-testid="journal-list">
          {products.map((p) => (
            <Link key={p.id} href={bestProductHref(base, p)} className="group grid grid-cols-[76px_1fr_auto] items-center gap-5 py-5" data-testid="journal-list-row">
              <span className="block overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
                <ThemedImage src={p.images[0]} alt={pName(p, locale)} className="aspect-square w-full" sizes="76px" />
              </span>
              <span className="min-w-0">
                <span className="block font-[family-name:var(--st-font-display)] text-xl leading-snug group-hover:text-[var(--st-accent)]">
                  {pName(p, locale)}
                </span>
                {opts.showAuthorByline ? (
                  <span className="mt-1 block text-[10px] tracking-[0.24em] uppercase text-[var(--st-muted)]">
                    {t(locale, 'بقلم فريق الدار — بغداد', 'By the house desk — Baghdad')}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 text-[12.5px] tabular-nums text-[var(--st-muted)]">
                {money(effectivePrice(p).current, store.currency, locale)}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-14">
          {products[0] ? (
            <Link href={bestProductHref(base, products[0])} className="group block border-b border-[var(--st-border)] pb-12">
              <div className="overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
                <ThemedImage src={products[0].images[0]} alt={pName(products[0], locale)} className="aspect-[16/9] w-full" sizes="100vw" imgClassName="transition-transform duration-[1400ms] group-hover:scale-[1.015]" />
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
                <div>
                  <p className="text-[10px] tracking-[0.28em] uppercase text-[var(--st-muted)]">{t(locale, 'القطعة الأولى', 'The opening piece')}</p>
                  <h2 className="mt-2 font-[family-name:var(--st-font-display)] text-4xl leading-tight md:text-5xl">{pName(products[0], locale)}</h2>
                </div>
                <p className="text-[14px] tabular-nums text-[var(--st-muted)]">{money(effectivePrice(products[0]).current, store.currency, locale)}</p>
              </div>
            </Link>
          ) : null}
          <div className="grid grid-cols-1 gap-x-6 gap-y-14 pt-12 sm:grid-cols-2">
            {products.slice(1).map((p, i) => (
              <Reveal key={p.id} delay={(i % 2) * 90} className={i % 2 === 1 ? 'sm:mt-14' : ''}>
                <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
              </Reveal>
            ))}
          </div>
        </div>
      )}

      {meta.totalPages > 1 ? (
        <div className="mt-16 flex items-center justify-center gap-10 text-[10.5px] tracking-[0.24em] uppercase">
          {meta.hasPrev ? <Link href={href(meta.page - 1)} className="st-underline">{t(locale, 'أعداد سابقة', 'Earlier issues')}</Link> : <span className="opacity-30">{t(locale, 'أعداد سابقة', 'Earlier issues')}</span>}
          <span className="text-[var(--st-muted)]">{meta.page} / {meta.totalPages}</span>
          {meta.hasNext ? <Link href={href(meta.page + 1)} className="st-underline">{t(locale, 'أعداد لاحقة', 'Later issues')}</Link> : <span className="opacity-30">{t(locale, 'أعداد لاحقة', 'Later issues')}</span>}
        </div>
      ) : null}
    </div>
  );
}
