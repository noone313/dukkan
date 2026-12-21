// bloom theme - home: pastel gradient hero with floating cards, chip categories, soft product grid
'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, Heart, RotateCcw, Sparkles, Truck } from 'lucide-react';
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
import { bloomAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function bloomOptions(store: StoreView) {
  const parsed = bloomAppearanceSchema.safeParse(store.themeOptions?.bloom ?? {});
  return parsed.success ? parsed.data : bloomAppearanceSchema.parse({});
}

export function bloomGrid(cols: '2' | '3' | '4') {
  if (cols === '2') return 'grid-cols-2';
  if (cols === '3') return 'grid-cols-2 md:grid-cols-3';
  return 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4';
}

export function bloomRound(round: 'soft' | 'round') {
  return round === 'round' ? 'rounded-[24px]' : 'rounded-[14px]';
}

export function Hero({ store, locale, base, categories }: ThemeBaseProps) {
  const opts = bloomOptions(store);
  const title = (locale === 'ar' ? store.heroTitleAr : store.heroTitleEn) ?? store.name;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  const category = categories[0];
  return (
    <section data-testid="hero" className="mx-auto max-w-7xl px-4 pt-5">
      <div className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(125deg,color-mix(in_srgb,var(--st-primary)_16%,var(--st-bg)),color-mix(in_srgb,var(--st-accent)_11%,var(--st-bg)))] px-6 py-9 md:px-12 md:py-14">
        <div className="relative grid items-center gap-8 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--st-card)] px-3 py-1 text-[10.5px] font-semibold text-[var(--st-primary)] shadow-[var(--st-shadow)]">
              <Sparkles className="size-3.5" aria-hidden />
              {t(locale, 'مجموعة جديدة', 'New collection')}
            </span>
            <h1 className="mt-4 min-h-[2.4em] font-[family-name:var(--st-font-display)] text-[30px] font-semibold leading-[1.12] tracking-tight text-balance md:text-[50px]">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-3 min-h-[48px] max-w-md text-[13px] leading-6 text-[var(--st-muted)] md:text-[14px]">{subtitle}</p>
            ) : (
              <div className="min-h-[48px]" aria-hidden />
            )}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link href={`${base}/products`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--st-primary)] px-6 text-[13px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90">
                {t(locale, 'تسوّق الآن', 'Shop now')}
                {locale === 'ar' ? <ArrowLeft className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
              </Link>
              <Link href={`${base}/products`} className="inline-flex min-h-11 items-center rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-5 text-[13px] font-medium">
                {t(locale, 'كل الأقسام', 'Browse all')}
              </Link>
            </div>
          </div>

          {opts.heroMode === 'float' ? (
            <div className="relative mx-auto w-full max-w-xs">
              <div className="rounded-[22px] bg-[var(--st-card)] p-3 shadow-[var(--st-shadow)]">
                <Link href={category ? `${base}/c/${category.slug}` : `${base}/products`} className="block">
                  <ThemedImage
                    src={category?.imageUrl ?? store.heroImageUrl}
                    alt={category ? (locale === 'ar' ? category.nameAr : category.nameEn) : store.name}
                    className="aspect-square w-full rounded-[16px]"
                    sizes="(max-width: 768px) 50vw, 288px"
                    priority
                  />
                </Link>
                <div className="flex h-[46px] items-center justify-between gap-2 px-1 pb-1 pt-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold leading-5">
                      {category ? (locale === 'ar' ? category.nameAr : category.nameEn) : store.name}
                    </p>
                    <p className="truncate text-[11px] leading-4 text-[var(--st-muted)]">{t(locale, 'تصفح القسم', 'Browse category')}</p>
                  </div>
                  <Link href={category ? `${base}/c/${category.slug}` : `${base}/products`} aria-label={t(locale, 'فتح القسم', 'Open category')} className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--st-primary)] text-[var(--st-primary-fg)]">
                    {locale === 'ar' ? <ArrowLeft className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
                  </Link>
                </div>
              </div>
              <div className="mt-3 flex h-10 items-center gap-2 rounded-full bg-[var(--st-card)] px-3 text-[11px] font-medium shadow-[var(--st-shadow)]">
                <span className="grid size-7 place-items-center rounded-full bg-[var(--st-band)] text-[var(--st-primary)]">
                  <Truck className="size-4" aria-hidden />
                </span>
                {t(locale, 'توصيل لكل العراق', 'Delivery across Iraq')}
              </div>
            </div>
          ) : (
            <ThemedImage src={store.heroImageUrl} alt={store.name} className="aspect-[4/3] w-full rounded-[22px] bg-[var(--st-card)]" sizes="(max-width: 768px) 100vw, 40vw" priority />
          )}
        </div>
      </div>
    </section>
  );
}

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  if (!categories.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-7">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="font-[family-name:var(--st-font-display)] text-[18px] font-semibold tracking-tight md:text-[22px]">
          {t(locale, 'تصفح الأقسام', 'Browse categories')}
        </h2>
        <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-[12px] font-medium text-[var(--st-primary)] hover:underline">
          {t(locale, 'عرض الكل', 'View all')}
        </Link>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`${base}/c/${category.slug}`}
            className="flex min-h-[64px] min-w-max items-center gap-2.5 rounded-full border border-[var(--st-border)] bg-[var(--st-card)] py-1.5 pe-4 ps-1.5 text-[12.5px] font-medium transition-colors hover:border-[var(--st-primary)]"
          >
            <span className="size-11 overflow-hidden rounded-full bg-[var(--st-band)]">
              {category.imageUrl ? (
                <ThemedImage src={category.imageUrl} alt={locale === 'ar' ? category.nameAr : category.nameEn} className="size-full" sizes="44px" />
              ) : (
                <span className="grid size-full place-items-center font-[family-name:var(--st-font-display)] text-[15px] text-[var(--st-primary)]">
                  {(locale === 'ar' ? category.nameAr : category.nameEn).slice(0, 1)}
                </span>
              )}
            </span>
            {locale === 'ar' ? category.nameAr : category.nameEn}
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const opts = bloomOptions(store);
  const { current, original } = effectivePrice(product);
  const pct = discountPct(product);
  const soldOut = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  return (
    <article
      data-testid="product-card"
      data-card-round={opts.cardRound}
      className={`group flex flex-col bg-[var(--st-card)] p-2.5 shadow-[var(--st-shadow)] transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${bloomRound(opts.cardRound)}`}
    >
      <Link href={bestProductHref(base, product)} aria-label={pName(product, locale)} className="relative block overflow-hidden rounded-[16px] bg-[var(--st-band)]">
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className="aspect-square w-full"
          sizes="(max-width: 768px) 50vw, 25vw"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        {pct ? (
          <span dir="ltr" className="absolute start-2 top-2 rounded-full bg-[var(--st-accent)] px-2 py-0.5 text-[10px] font-semibold text-[var(--st-accent-fg)]">
            −{pct}%
          </span>
        ) : null}
        {soldOut ? (
          <span className="absolute inset-x-2 bottom-2 rounded-full bg-[color-mix(in_srgb,var(--st-fg)_78%,transparent)] py-1 text-center text-[10px] font-medium text-[var(--st-bg)]">
            {t(locale, 'نفد المخزون', 'Sold out')}
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col px-1 pt-2.5">
        <Link href={bestProductHref(base, product)} className="line-clamp-2 min-h-[2.7em] text-[12.5px] font-medium leading-[1.35] hover:text-[var(--st-primary)]">
          {pName(product, locale)}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[15px] font-bold tabular-nums">{money(current, store.currency, locale)}</span>
          {original ? <span className="text-[11px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span> : null}
        </div>
        <p className={`mt-1 min-h-[1.2em] text-[10.5px] ${lowStock ? 'font-medium text-[var(--st-accent)]' : 'text-[var(--st-muted)]'}`}>
          {lowStock ? t(locale, `متبقي ${product.stock} فقط`, `Only ${product.stock} left`) : soldOut ? t(locale, 'غير متوفر حالياً', 'Currently unavailable') : ''}
        </p>
        <AddToCartButton
          slug={store.slug}
          productId={product.id}
          disabled={soldOut}
          label={soldOut ? t(locale, 'نفد المخزون', 'Sold out') : t(locale, 'أضف إلى السلة', 'Add to cart')}
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--st-primary)_10%,var(--st-card))] px-3 text-[12px] font-semibold text-[var(--st-primary)] transition-colors hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-10"
        />
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  const opts = bloomOptions(store);
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="font-[family-name:var(--st-font-display)] text-[18px] font-semibold tracking-tight md:text-[22px]">{title}</h2>
        {viewAllHref ? (
          <Link href={viewAllHref} className="inline-flex min-h-8 items-center gap-1 text-[12px] font-medium text-[var(--st-primary)] hover:underline">
            {t(locale, 'عرض الكل', 'View all')}
            {locale === 'ar' ? <ArrowLeft className="size-3.5" aria-hidden /> : <ArrowRight className="size-3.5" aria-hidden />}
          </Link>
        ) : null}
      </div>
      <div className={`grid gap-3 md:gap-4 ${bloomGrid(opts.gridColumns)}`}>
        {products.slice(0, Number(opts.gridColumns) * 2).map((product) => (
          <ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
        ))}
      </div>
    </section>
  );
}

function Perks({ locale }: { locale: 'ar' | 'en' }) {
  const items = [
    { icon: Truck, ar: 'توصيل سريع', en: 'Fast delivery' },
    { icon: RotateCcw, ar: 'إرجاع مريح', en: 'Easy returns' },
    { icon: Heart, ar: 'اختيار بعناية', en: 'Picked with care' },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-4">
      <div className="grid grid-cols-1 gap-3 rounded-[24px] border border-[var(--st-border)] bg-[var(--st-card)] p-4 shadow-[var(--st-shadow)] sm:grid-cols-3">
        {items.map((item) => (
          <div key={item.ar} className="flex min-h-14 items-center gap-3 rounded-[18px] px-2">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--st-band)] text-[var(--st-primary)]">
              <item.icon className="size-5" aria-hidden />
            </span>
            <span className="text-[13px] font-medium">{t(locale, item.ar, item.en)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const opts = bloomOptions(store);
  const showcase = featured;
  const fresh = latest.filter((product) => !featured.some((item) => item.id === product.id));
  return (
    <div
      data-testid="bloom-home"
      data-grid-columns={opts.gridColumns}
      data-hero-mode={opts.heroMode}
      data-card-round={opts.cardRound}
      className="pb-6"
    >
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}
      {sections.includes('categories') ? <CategoryStrip store={store} locale={locale} base={base} categories={categories} /> : null}
      {sections.includes('featured') && showcase.length > 0 ? (
        <Reveal>
          <ProductGridSection store={store} locale={locale} base={base} categories={categories} products={showcase} title={t(locale, 'مختارات لطيفة', 'Lovely picks')} viewAllHref={viewAllHref} />
        </Reveal>
      ) : null}
      <Perks locale={locale} />
      {sections.includes('newArrivals') && fresh.length > 0 ? (
        <Reveal>
          <ProductGridSection store={store} locale={locale} base={base} categories={categories} products={fresh} title={t(locale, 'وصل حديثاً', 'New arrivals')} viewAllHref={viewAllHref} />
        </Reveal>
      ) : null}
    </div>
  );
}
