// mono theme - home: typographic hero, category index, image-led product rows, black promo bar
'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type {
  StoreView,
  ThemeBaseProps,
  ThemeGridSectionProps,
  ThemeHomeProps,
  ThemeProductCardProps,
} from '../types';
import {
  AddToCartButton,
  Reveal,
  ThemedImage,
  bestProductHref,
  discountPct,
  effectivePrice,
  money,
  pName,
} from '../shared';
import { monoAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function monoOptions(store: StoreView) {
  const parsed = monoAppearanceSchema.safeParse(store.themeOptions?.mono ?? {});
  return parsed.success ? parsed.data : monoAppearanceSchema.parse({});
}

export function monoGrid(cols: '2' | '3' | '4') {
  if (cols === '2') return 'grid-cols-2';
  if (cols === '3') return 'grid-cols-2 md:grid-cols-3';
  return 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4';
}

export function Hero({ store, locale, base }: ThemeBaseProps) {
  const title = (locale === 'ar' ? store.heroTitleAr : store.heroTitleEn) ?? store.name;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  return (
    <section data-testid="hero" className="mx-auto max-w-7xl px-4 pb-10 pt-10 md:pb-14 md:pt-16">
      <p className="text-[10.5px] uppercase tracking-[0.2em] text-[var(--st-muted)]">
        {t(locale, 'متجر المؤسسة', 'The institutional store')}
      </p>
      <h1 className="mt-5 max-w-4xl font-[family-name:var(--st-font-display)] text-[34px] font-light leading-[1.05] tracking-[-0.02em] text-balance md:text-[64px]">
        {title}
      </h1>
      <div className="mt-6 flex flex-col gap-5 border-t border-[var(--st-border)] pt-5 md:flex-row md:items-end md:justify-between">
        <p className="max-w-md text-[13px] leading-6 text-[var(--st-muted)]">
          {subtitle ?? t(locale, 'منتجات مختارة بعناية، بأسعار واضحة وتوصيل موثوق.', 'Considered products, clear prices and reliable delivery.')}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`${base}/products`}
            className="inline-flex min-h-11 items-center gap-2 bg-[var(--st-primary)] px-6 text-[12px] font-medium uppercase tracking-[0.12em] text-[var(--st-primary-fg)] transition-opacity hover:opacity-85"
          >
            {t(locale, 'تسوّق', 'Shop')}
            {locale === 'ar' ? <ArrowLeft className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
          </Link>
          <Link
            href={`${base}/products`}
            className="inline-flex min-h-11 items-center border border-[var(--st-border)] px-6 text-[12px] uppercase tracking-[0.12em] transition-colors hover:border-[var(--st-fg)]"
          >
            {t(locale, 'الكتالوج', 'Catalogue')}
          </Link>
        </div>
      </div>
    </section>
  );
}

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  if (!categories.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 pb-10">
      <p className="mb-3 text-[10.5px] uppercase tracking-[0.2em] text-[var(--st-muted)]">
        {t(locale, 'فهرس الأقسام', 'Category index')}
      </p>
      <nav className="grid gap-px border-t border-[var(--st-border)] sm:grid-cols-2 lg:grid-cols-3" aria-label={t(locale, 'الأقسام', 'Categories')}>
        {categories.map((category, index) => (
          <Link
            key={category.id}
            href={`${base}/c/${category.slug}`}
            className="group flex min-h-12 items-center gap-3 border-b border-[var(--st-border)] py-2 text-[13px] sm:odd:border-e sm:odd:pe-4"
          >
            <span className="text-[10.5px] tabular-nums text-[var(--st-muted)]">{String(index + 1).padStart(2, '0')}</span>
            <span className="flex-1 truncate">{locale === 'ar' ? category.nameAr : category.nameEn}</span>
            <ArrowLeft className="size-3.5 text-[var(--st-muted)] transition-transform group-hover:-translate-x-0.5 rtl:block ltr:hidden" aria-hidden />
            <ArrowRight className="hidden size-3.5 text-[var(--st-muted)] transition-transform group-hover:translate-x-0.5 ltr:block" aria-hidden />
          </Link>
        ))}
      </nav>
    </section>
  );
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const opts = monoOptions(store);
  const { current, original } = effectivePrice(product);
  const pct = discountPct(product);
  const soldOut = product.stock <= 0;
  return (
    <article data-testid="product-card" data-image-ratio={opts.imageRatio} className="group flex flex-col">
      <Link
        href={bestProductHref(base, product)}
        aria-label={pName(product, locale)}
        className="block overflow-hidden bg-[var(--st-band)]"
      >
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className={opts.imageRatio === 'square' ? 'aspect-square w-full' : 'aspect-[4/5] w-full'}
          sizes="(max-width: 768px) 50vw, 33vw"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </Link>
      <div className="flex flex-1 flex-col pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <Link href={bestProductHref(base, product)} className="line-clamp-2 text-[12.5px] leading-snug hover:underline">
            {pName(product, locale)}
          </Link>
          <span className="shrink-0 text-[12.5px] font-medium tabular-nums">{money(current, store.currency, locale)}</span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[10.5px] uppercase tracking-[0.08em] text-[var(--st-muted)]">
          {original ? <span className="line-through">{money(original, store.currency, locale)}</span> : null}
          {pct ? <span>{t(locale, `خصم ${pct}%`, `${pct}% off`)}</span> : null}
          {soldOut ? <span>{t(locale, 'نفد المخزون', 'Sold out')}</span> : null}
        </p>
        <AddToCartButton
          slug={store.slug}
          productId={product.id}
          disabled={soldOut}
          label={soldOut ? t(locale, 'نفد المخزون', 'Sold out') : t(locale, 'أضف إلى السلة', 'Add to cart')}
          className="mt-2 inline-flex min-h-11 items-center self-start text-[11px] uppercase tracking-[0.1em] text-[var(--st-muted)] underline-offset-4 transition-colors hover:text-[var(--st-fg)] hover:underline disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-8"
        />
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  const opts = monoOptions(store);
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-5 flex items-end justify-between gap-4 border-b border-[var(--st-border)] pb-3">
        <h2 className="text-[11px] font-medium uppercase tracking-[0.2em]">{title}</h2>
        {viewAllHref ? (
          <Link href={viewAllHref} className="inline-flex min-h-7 items-center text-[11px] uppercase tracking-[0.12em] text-[var(--st-muted)] underline-offset-4 hover:text-[var(--st-fg)] hover:underline">
            {t(locale, 'عرض الكل', 'View all')}
          </Link>
        ) : null}
      </div>
      <div className={`grid gap-x-4 gap-y-9 md:gap-x-6 ${monoGrid(opts.gridColumns)}`}>
        {products.slice(0, Number(opts.gridColumns) * 2).map((product) => (
          <ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
        ))}
      </div>
    </section>
  );
}

function PromoBar({ locale, base }: ThemeBaseProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-col justify-between gap-6 bg-[var(--st-fg)] px-6 py-10 text-[var(--st-bg)] md:flex-row md:items-end md:px-10 md:py-14">
        <p className="max-w-2xl font-[family-name:var(--st-font-display)] text-[24px] font-light leading-tight tracking-tight md:text-[40px]">
          {t(locale, 'كل ما تحتاجه، بترتيب يسهل تصفّحه.', 'Everything you need, arranged to be browsed.')}
        </p>
        <Link href={`${base}/products`} className="inline-flex min-h-11 w-fit items-center gap-2 border border-current px-5 text-[12px] uppercase tracking-[0.12em]">
          {t(locale, 'تصفح الكل', 'Browse all')}
          {locale === 'ar' ? <ArrowLeft className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
        </Link>
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const opts = monoOptions(store);
  const showcase = featured;
  const fresh = latest.filter((product) => !featured.some((item) => item.id === product.id));
  return (
    <div
      data-testid="mono-home"
      data-grid-columns={opts.gridColumns}
      data-image-ratio={opts.imageRatio}
      data-show-promo-bar={String(opts.showPromoBar)}
      className="pb-6"
    >
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}
      {sections.includes('categories') ? <CategoryStrip store={store} locale={locale} base={base} categories={categories} /> : null}
      {sections.includes('featured') && showcase.length > 0 ? (
        <Reveal>
          <ProductGridSection store={store} locale={locale} base={base} categories={categories} products={showcase} title={t(locale, 'مختارات', 'Selected')} viewAllHref={viewAllHref} />
        </Reveal>
      ) : null}
      {opts.showPromoBar ? <PromoBar store={store} locale={locale} base={base} categories={categories} /> : null}
      {sections.includes('newArrivals') && fresh.length > 0 ? (
        <Reveal>
          <ProductGridSection store={store} locale={locale} base={base} categories={categories} products={fresh} title={t(locale, 'وصل حديثاً', 'New arrivals')} viewAllHref={viewAllHref} />
        </Reveal>
      ) : null}
    </div>
  );
}
