// FIX: street theme - home sections (Hero, CategoryStrip, ProductCard, ProductGridSection, Home)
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
import { streetAppearanceSchema } from './schema';

export function streetOptions(store: StoreView) {
  const parsed = streetAppearanceSchema.safeParse(store.themeOptions?.street ?? {});
  return parsed.success ? parsed.data : streetAppearanceSchema.parse({});
}

export function streetGridClass(cols: '2' | '3' | '4') {
  return cols === '2' ? 'grid-cols-2' : cols === '3' ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-2 md:grid-cols-4';
}

export function Hero({ store, locale, base }: ThemeBaseProps) {
  const { t } = useTheme();
  const title = (locale === 'ar' ? store.heroTitleAr : store.heroTitleEn) ?? store.name;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  return (
    <section className="border-b-2 border-[var(--st-primary)] bg-[var(--st-bg)]" data-testid="hero">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-10 md:grid-cols-[1.15fr_0.85fr] md:items-end md:px-8 md:py-16">
        <div>
          <p className="inline-block -rotate-2 border-2 border-[var(--st-primary)] bg-[var(--st-accent)] px-3 py-1 text-[11px] font-extrabold uppercase text-[var(--st-accent-fg)] shadow-[3px_3px_0_0_var(--st-primary)]">
            {t('theme.street.hero.kicker')}
          </p>
          <h1 className="mt-6 font-[family-name:var(--st-font-display)] text-[clamp(2.8rem,9vw,6.5rem)] font-black uppercase leading-[0.88] tracking-[-0.04em]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-6 min-h-14 max-w-xl md:min-h-0 border-s-4 border-[var(--st-primary)] ps-4 text-base font-semibold leading-7 text-[var(--st-muted)]">
              {subtitle}
            </p>
          ) : null}
          <Link
            href={`${base}/products`}
            className="mt-8 inline-flex min-h-12 items-center gap-2 border-2 border-[var(--st-primary)] bg-[var(--st-primary)] px-7 text-sm font-extrabold uppercase text-[var(--st-primary-fg)] shadow-[var(--st-shadow)] transition-transform hover:-translate-y-0.5"
          >
            {t('storefront.hero.shopNow')}
            <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={2.6} />
          </Link>
        </div>
        <div className="relative">
          <div className="border-2 border-[var(--st-primary)] bg-[var(--st-band)] shadow-[var(--st-shadow)]">
            <ThemedImage
              src={store.heroImageUrl}
              alt={store.name}
              className="aspect-[4/5] w-full"
              sizes="(max-width: 768px) 100vw, 40vw"
              priority
            />
          </div>
          <span className="absolute -bottom-4 start-4 inline-block -rotate-3 border-2 border-[var(--st-primary)] bg-[var(--st-bg)] px-3 py-1 text-[11px] font-extrabold uppercase text-[var(--st-fg)] shadow-[3px_3px_0_0_var(--st-primary)]">
            {t('theme.street.hero.limitedDrop')}
          </span>
        </div>
      </div>
    </section>
  );
}

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  const { t } = useTheme();
  if (!categories.length) return null;
  return (
    <section className="mx-auto max-w-[1400px] px-4 py-12 md:px-8">
      <p className="mb-5 text-[12px] font-extrabold uppercase text-[var(--st-muted)]">{t('theme.street.hero.browseCategories')}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {categories.slice(0, 8).map((c, i) => (
          <Link
            key={c.id}
            href={`${base}/c/${c.slug}`}
            className="group flex min-h-24 flex-col justify-between border-2 border-[var(--st-primary)] bg-[var(--st-card)] p-4 transition-colors hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)]"
          >
            <span className="font-[family-name:var(--st-font-display)] text-xs font-black tabular-nums text-[var(--st-accent)]">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="mt-3 flex items-center justify-between gap-2 font-[family-name:var(--st-font-display)] text-xl font-black uppercase leading-none">
              {locale === 'ar' ? c.nameAr : c.nameEn}
              <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" strokeWidth={2.6} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const { t } = useTheme();
  const { current } = effectivePrice(product);
  const opts = streetOptions(store);
  const pct = discountPct(product);
  const soldOut = product.stock <= 0;
  return (
    <article
      className="group relative flex h-full flex-col border-2 border-[var(--st-primary)] bg-[var(--st-card)] transition-transform duration-200 hover:-translate-y-1"
      data-testid="product-card"
      data-badge-style={opts.badgeStyle}
    >
      <Link
        href={bestProductHref(base, product)}
        className="relative block overflow-hidden border-b-2 border-[var(--st-primary)] bg-[var(--st-band)]"
      >
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className="aspect-square w-full"
          sizes="(max-width: 768px) 50vw, 25vw"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.04]"
        />
        {pct && opts.badgeStyle === 'sticker' ? (
          <span
            data-testid="product-badge"
            className="absolute start-3 top-3 inline-block -rotate-3 border-2 border-[var(--st-primary)] bg-[var(--st-accent)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--st-accent-fg)] shadow-[3px_3px_0_0_var(--st-primary)]"
          >
            −{pct}%
          </span>
        ) : null}
        {pct && opts.badgeStyle === 'tag' ? (
          <span
            data-testid="product-badge"
            className="absolute start-0 top-0 border-b-2 border-e-2 border-[var(--st-primary)] bg-[var(--st-accent)] px-2.5 py-1 text-[10px] font-extrabold uppercase text-[var(--st-accent-fg)]"
          >
            −{pct}%
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3 md:p-4">
        <Link
          href={bestProductHref(base, product)}
          className="font-[family-name:var(--st-font-display)] text-lg font-extrabold uppercase leading-tight tracking-[-0.01em] hover:underline"
        >
          {pName(product, locale)}
        </Link>
        <p className="mt-auto flex flex-wrap items-baseline gap-2 text-[15px] font-extrabold tabular-nums">
          {money(current, store.currency, locale)}
          {product.salePrice ? (
            <span className="text-xs font-bold text-[var(--st-muted)] line-through">{money(product.price, store.currency, locale)}</span>
          ) : null}
        </p>
        <AddToCartButton
          slug={store.slug}
          productId={product.id}
          disabled={soldOut}
          label={soldOut ? t('storefront.product.soldOut') : t('storefront.product.addShort')}
          openDrawer={false}
          className="mt-1 inline-flex h-10 w-full items-center justify-center border-2 border-[var(--st-primary)] bg-[var(--st-bg)] text-[12px] font-extrabold uppercase transition-colors hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)] disabled:cursor-not-allowed disabled:opacity-40"
        />
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  const { t } = useTheme();
  const opts = streetOptions(store);
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-[1400px] px-4 py-12 md:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--st-primary)] pb-4">
        <h2 className="font-[family-name:var(--st-font-display)] text-3xl font-black uppercase leading-none tracking-[-0.03em] md:text-5xl">
          {title}
        </h2>
        {viewAllHref ? (
          <Link
            href={viewAllHref}
            className="inline-flex min-h-8 items-center gap-2 text-[12px] font-extrabold uppercase underline decoration-2 underline-offset-4 hover:text-[var(--st-accent)]"
          >
            {t('storefront.product.viewAll')}
            <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={2.4} />
          </Link>
        ) : null}
      </div>
      <div className={`grid gap-4 md:gap-5 ${streetGridClass(opts.gridColumns)}`}>
        {products.slice(0, Number(opts.gridColumns) * 2).map((p) => (
          <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
        ))}
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const { t } = useTheme();
  const opts = streetOptions(store);
  const showcase = featured.length > 0 ? featured : latest;
  const fresh = latest.length > 0 ? latest : featured;
  const grid = streetGridClass(opts.gridColumns);
  return (
    <div
      className="pb-16"
      data-testid="street-home"
      data-grid-columns={opts.gridColumns}
      data-badge-style={opts.badgeStyle}
      data-marquee={opts.marquee ? 'on' : 'off'}
    >
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}

      {sections.includes('categories') ? <CategoryStrip store={store} locale={locale} base={base} categories={categories} /> : null}

      {sections.includes('featured') && showcase.length > 0 ? (
        <section className="mx-auto max-w-[1400px] px-4 py-12 md:px-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--st-primary)] pb-4">
            <h2 className="font-[family-name:var(--st-font-display)] text-3xl font-black uppercase leading-none tracking-[-0.03em] md:text-5xl">
              {t('theme.street.home.mostWanted')}
            </h2>
            <Link
              href={viewAllHref}
              className="inline-flex min-h-8 items-center gap-2 text-[12px] font-extrabold uppercase underline decoration-2 underline-offset-4 hover:text-[var(--st-accent)]"
            >
              {t('storefront.product.viewAll')}
              <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={2.4} />
            </Link>
          </div>
          <div className={`grid gap-4 md:gap-5 ${grid}`} data-testid="street-featured-grid">
            {showcase.slice(0, Number(opts.gridColumns) * 2).map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}

      {sections.includes('newArrivals') && fresh.length > 0 ? (
        <section className="mx-auto max-w-[1400px] px-4 py-12 md:px-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--st-primary)] pb-4">
            <h2 className="font-[family-name:var(--st-font-display)] text-3xl font-black uppercase leading-none tracking-[-0.03em] md:text-5xl">
              {t('theme.street.home.justDropped')}
            </h2>
          </div>
          <div className={`grid gap-4 md:gap-5 ${grid}`}>
            {fresh.slice(0, Number(opts.gridColumns) * 2).map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
