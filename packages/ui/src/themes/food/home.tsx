// FIX: food theme - home sections (Hero, CategoryStrip tabs, ProductCard, ProductGridSection, Home)
'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type {
  StoreView,
  ThemeBaseProps,
  ThemeGridSectionProps,
  ThemeHomeProps,
  ThemeProductCardProps,
} from '../types';
import {
  AddToCartButton,
  ThemedImage,
  bestProductHref,
  discountPct,
  effectivePrice,
  money,
  pName,
} from '../shared';
import { useTheme } from '../shared/theme-context';
import { foodAppearanceSchema } from './schema';

export function foodOptions(store: StoreView) {
  const parsed = foodAppearanceSchema.safeParse(store.themeOptions?.food ?? {});
  return parsed.success ? parsed.data : foodAppearanceSchema.parse({});
}

export function foodGridClass(layout: 'grid' | 'list') {
  return layout === 'list' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
}

export function Hero({ store, locale, base }: ThemeBaseProps) {
  const { t } = useTheme();
  const title = (locale === 'ar' ? store.heroTitleAr : store.heroTitleEn) ?? store.name;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-6 md:px-6 md:pt-10" data-testid="hero">
      <div className="grid items-center gap-6 rounded-[calc(var(--st-radius)*1.7)] bg-[var(--st-band)] p-5 md:grid-cols-[1fr_0.9fr] md:p-10">
        <div>
          <p className="inline-flex items-center rounded-full bg-[var(--st-card)] px-3 py-1 text-[12px] font-bold text-[var(--st-primary)]">
            {t('theme.food.hero.kicker')}
          </p>
          <h1 className="mt-4 font-[family-name:var(--st-font-display)] text-3xl font-extrabold leading-tight tracking-tight text-[var(--st-fg)] md:text-5xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-4 min-h-12 max-w-md text-[15px] leading-7 text-[var(--st-muted)] md:min-h-0">{subtitle}</p>
          ) : null}
          <Link
            href={`${base}/products`}
            className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--st-primary)] px-7 text-sm font-bold text-[var(--st-primary-fg)] shadow-[var(--st-shadow)] transition-transform hover:-translate-y-0.5"
          >
            {t('theme.food.hero.cta')}
            <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={2.4} />
          </Link>
        </div>
        <div className="overflow-hidden rounded-[calc(var(--st-radius)*1.4)] bg-[var(--st-card)]">
          <ThemedImage
            src={store.heroImageUrl}
            alt={store.name}
            className="aspect-[4/3] w-full"
            sizes="(max-width: 768px) 100vw, 45vw"
            priority
          />
        </div>
      </div>
    </section>
  );
}

export function CategoryStrip({ store, locale, base, categories }: ThemeBaseProps) {
  const { t } = useTheme();
  const opts = foodOptions(store);
  if (!opts.showCategoryTabs || !categories.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-6 md:px-6" data-testid="food-category-tabs">
      <nav className="st-no-scrollbar flex gap-2 overflow-x-auto pb-1" aria-label={t('storefront.header.categories')}>
        {categories.slice(0, 8).map((c) => (
          <Link
            key={c.id}
            href={`${base}/c/${c.slug}`}
            className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-4 text-[13px] font-semibold text-[var(--st-fg)] transition-colors hover:border-[var(--st-primary)] hover:text-[var(--st-primary)]"
          >
            {locale === 'ar' ? c.nameAr : c.nameEn}
          </Link>
        ))}
      </nav>
    </section>
  );
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const { t } = useTheme();
  const { current, original } = effectivePrice(product);
  const opts = foodOptions(store);
  const pct = discountPct(product);
  const soldOut = product.stock <= 0;
  const list = opts.menuLayout === 'list';
  return (
    <article
      data-testid="product-card"
      data-menu-layout={opts.menuLayout}
      data-price-style={opts.priceStyle}
      className={`group relative flex overflow-hidden rounded-[calc(var(--st-radius)*1.5)] border border-[var(--st-border)] bg-[var(--st-card)] shadow-[var(--st-shadow)] transition-transform duration-200 hover:-translate-y-1 ${
        list ? 'flex-row items-stretch' : 'h-full flex-col'
      }`}
    >
      <Link
        href={bestProductHref(base, product)}
        className={`relative block shrink-0 overflow-hidden rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-band)] ${
          list ? 'my-2 ms-2 w-28 sm:w-40' : 'mx-2 mt-2'
        }`}
      >
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className={list ? 'aspect-square w-full' : 'aspect-[4/3] w-full'}
          sizes={list ? '160px' : '(max-width: 640px) 100vw, 33vw'}
          imgClassName="transition-transform duration-300 group-hover:scale-[1.04]"
        />
        {pct ? (
          <span
            data-testid="product-badge"
            className="absolute start-2 top-2 inline-flex items-center rounded-full bg-[var(--st-accent)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--st-accent-fg)]"
          >
            −{pct}%
          </span>
        ) : null}
        {soldOut ? (
          <span className="absolute end-2 top-2 inline-flex items-center rounded-full bg-[var(--st-card)] px-2.5 py-1 text-[11px] font-bold text-[var(--st-muted)]">
            {t('theme.food.product.soldOut')}
          </span>
        ) : null}
      </Link>
      <div className={`flex min-w-0 flex-1 flex-col gap-1.5 ${list ? 'py-3 pe-4' : 'p-4'}`}>
        <Link
          href={bestProductHref(base, product)}
          className="font-[family-name:var(--st-font-display)] text-base font-bold leading-snug text-[var(--st-fg)] hover:text-[var(--st-primary)]"
        >
          {pName(product, locale)}
        </Link>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          {opts.priceStyle === 'badge' ? (
            <span
              data-testid="food-price-badge"
              className="inline-flex min-h-8 items-center rounded-full bg-[var(--st-primary)] px-3 text-sm font-extrabold tabular-nums text-[var(--st-primary-fg)]"
            >
              {money(current, store.currency, locale)}
            </span>
          ) : (
            <span data-testid="food-price-inline" className="text-base font-extrabold tabular-nums text-[var(--st-fg)]">
              {money(current, store.currency, locale)}
            </span>
          )}
          {original ? (
            <span className="text-xs font-semibold text-[var(--st-muted)] line-through">
              {money(original, store.currency, locale)}
            </span>
          ) : null}
          <AddToCartButton
            slug={store.slug}
            productId={product.id}
            disabled={soldOut}
            label={soldOut ? t('theme.food.product.soldOut') : t('storefront.product.addShort')}
            openDrawer={false}
            className="inline-flex min-h-9 items-center justify-center rounded-full bg-[var(--st-band)] px-4 text-[12px] font-bold text-[var(--st-primary)] transition-colors hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)] disabled:cursor-not-allowed disabled:opacity-40"
          />
        </div>
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  const { t } = useTheme();
  const opts = foodOptions(store);
  if (!products.length) return null;
  const limit = opts.menuLayout === 'list' ? 4 : 6;
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-[family-name:var(--st-font-display)] text-2xl font-extrabold tracking-tight text-[var(--st-fg)] md:text-3xl">
          {title}
        </h2>
        {viewAllHref ? (
          <Link
            href={viewAllHref}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold text-[var(--st-primary)] hover:bg-[var(--st-band)]"
          >
            {t('storefront.product.viewAll')}
            <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={2.4} />
          </Link>
        ) : null}
      </div>
      <div className={`grid gap-4 md:gap-5 ${foodGridClass(opts.menuLayout)}`}>
        {products.slice(0, limit).map((p) => (
          <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
        ))}
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const { t } = useTheme();
  const opts = foodOptions(store);
  const showcase = featured.length > 0 ? featured : latest;
  const fresh = latest.length > 0 ? latest : featured;
  const freshOnly = fresh.filter((p) => !showcase.some((s) => s.id === p.id));
  const freshList = freshOnly.length > 0 ? freshOnly : fresh;
  return (
    <div
      className="pb-12"
      data-testid="food-home"
      data-menu-layout={opts.menuLayout}
      data-price-style={opts.priceStyle}
      data-show-category-tabs={String(opts.showCategoryTabs)}
    >
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}

      {sections.includes('categories') ? <CategoryStrip store={store} locale={locale} base={base} categories={categories} /> : null}

      {sections.includes('featured') && showcase.length > 0 ? (
        <ProductGridSection
          store={store}
          locale={locale}
          base={base}
          categories={categories}
          products={showcase}
          title={t('theme.food.home.featuredTitle')}
          viewAllHref={viewAllHref}
        />
      ) : null}

      {sections.includes('newArrivals') && freshList.length > 0 ? (
        <ProductGridSection
          store={store}
          locale={locale}
          base={base}
          categories={categories}
          products={freshList}
          title={t('theme.food.home.newTitle')}
          viewAllHref={viewAllHref}
        />
      ) : null}
    </div>
  );
}
