// FIX: minimal theme - home sections (Hero, CategoryStrip, ProductCard, ProductGridSection, Home)
'use client';

import Link from 'next/link';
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
  effectivePrice,
  money,
  pName,
} from '../shared';
import { useTheme } from '../shared/theme-context';
import { minimalAppearanceSchema } from './schema';

export function minimalOptions(store: StoreView) {
  const parsed = minimalAppearanceSchema.safeParse(store.themeOptions?.minimal ?? {});
  return parsed.success ? parsed.data : minimalAppearanceSchema.parse({});
}

export function minimalGridClass(cols: '2' | '3' | '4') {
  return cols === '2' ? 'grid-cols-2' : cols === '3' ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-2 md:grid-cols-4';
}

export function Hero({ store, locale, base }: ThemeBaseProps) {
  const { t } = useTheme();
  const title = (locale === 'ar' ? store.heroTitleAr : store.heroTitleEn) ?? store.name;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  return (
    <section className="mx-auto max-w-6xl px-5 pb-6 pt-10 md:pt-14" data-testid="hero">
      <p className="text-[11px] tracking-[0.16em] text-[var(--st-muted)] uppercase">
        {t('theme.minimal.hero.kicker')}
      </p>
      <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <h1 className="max-w-2xl font-[family-name:var(--st-font-display)] text-2xl font-medium leading-tight tracking-tight text-balance md:text-4xl">
          {title}
        </h1>
        <div className="max-w-sm">
          {subtitle ? <p className="text-[13px] leading-6 text-[var(--st-muted)]">{subtitle}</p> : null}
          <Link
            href={`${base}/products`}
            className="mt-3 inline-flex min-h-8 items-center text-[12px] text-[var(--st-fg)] underline decoration-[var(--st-fg)] underline-offset-4 hover:text-[var(--st-muted)]"
          >
            {t('theme.minimal.hero.cta')}
          </Link>
        </div>
      </div>
      <div className="mt-8 overflow-hidden bg-[var(--st-band)]">
        <ThemedImage
          src={store.heroImageUrl}
          alt={store.name}
          className="aspect-[16/10] w-full md:aspect-[21/9]"
          sizes="(max-width: 1200px) 100vw, 1152px"
          priority
        />
      </div>
    </section>
  );
}

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  const { t } = useTheme();
  if (!categories.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-6">
      <p className="text-[11px] tracking-[0.16em] text-[var(--st-muted)] uppercase">{t('storefront.header.categories')}</p>
      <nav className="mt-3 flex flex-wrap gap-x-6 gap-y-1" aria-label={t('storefront.header.categories')}>
        {categories.slice(0, 8).map((c) => (
          <Link
            key={c.id}
            href={`${base}/c/${c.slug}`}
            className="inline-flex min-h-8 items-center text-[13px] text-[var(--st-fg)] underline-offset-4 hover:underline"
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
  const { current } = effectivePrice(product);
  const opts = minimalOptions(store);
  const soldOut = product.stock <= 0;
  return (
    <article className="group" data-testid="product-card" data-show-sku={String(opts.showSku)}>
      <Link href={bestProductHref(base, product)} className="block overflow-hidden bg-[var(--st-band)]">
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className="aspect-[4/5] w-full"
          sizes="(max-width: 768px) 50vw, 25vw"
          imgClassName="opacity-100 transition-opacity duration-200 group-hover:opacity-90"
        />
      </Link>
      <div className="pt-3">
        <Link
          href={bestProductHref(base, product)}
          className="text-[13px] font-medium leading-snug text-[var(--st-fg)] underline-offset-4 hover:underline"
        >
          {pName(product, locale)}
        </Link>
        <p className="mt-1 text-[12px] tabular-nums text-[var(--st-muted)]">{money(current, store.currency, locale)}</p>
        {opts.showSku && product.sku ? (
          <p data-testid="card-sku" className="mt-1 font-mono text-[10px] tracking-[0.08em] text-[var(--st-muted)] uppercase">
            {product.sku}
          </p>
        ) : null}
        <AddToCartButton
          slug={store.slug}
          productId={product.id}
          disabled={soldOut}
          label={soldOut ? t('storefront.product.soldOut') : t('storefront.product.addShort')}
          openDrawer={false}
          className="mt-2 inline-flex min-h-6 items-center py-0.5 text-[11px] text-[var(--st-muted)] underline-offset-4 hover:text-[var(--st-fg)] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  const { t } = useTheme();
  const opts = minimalOptions(store);
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="font-[family-name:var(--st-font-display)] text-lg font-medium tracking-tight md:text-xl">{title}</h2>
        {viewAllHref ? (
          <Link href={viewAllHref} className="inline-flex min-h-7 items-center text-[12px] text-[var(--st-muted)] underline-offset-4 hover:text-[var(--st-fg)] hover:underline">
            {t('storefront.product.viewAll')}
          </Link>
        ) : null}
      </div>
      <div className={`grid gap-x-4 gap-y-10 md:gap-x-6 ${minimalGridClass(opts.gridColumns)}`}>
        {products.slice(0, Number(opts.gridColumns) * 2).map((p) => (
          <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
        ))}
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const { t } = useTheme();
  const opts = minimalOptions(store);
  const showcase = featured.length > 0 ? featured : latest;
  const fresh = latest.length > 0 ? latest : featured;
  const grid = minimalGridClass(opts.gridColumns);
  return (
    <div
      className="pb-12"
      data-testid="minimal-home"
      data-grid-columns={opts.gridColumns}
      data-show-sku={String(opts.showSku)}
      data-header-style={opts.headerStyle}
    >
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}

      {sections.includes('categories') ? <CategoryStrip store={store} locale={locale} base={base} categories={categories} /> : null}

      {sections.includes('featured') && showcase.length > 0 ? (
        <section className="mx-auto max-w-6xl px-5 py-10">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="font-[family-name:var(--st-font-display)] text-lg font-medium tracking-tight md:text-xl">
              {t('theme.minimal.home.selected')}
            </h2>
            <Link href={viewAllHref} className="inline-flex min-h-7 items-center text-[12px] text-[var(--st-muted)] underline-offset-4 hover:text-[var(--st-fg)] hover:underline">
              {t('storefront.product.viewAll')}
            </Link>
          </div>
          <div className={`grid gap-x-4 gap-y-10 md:gap-x-6 ${grid}`} data-testid="minimal-featured-grid">
            {showcase.slice(0, Number(opts.gridColumns) * 2).map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}

      {sections.includes('newArrivals') && fresh.length > 0 ? (
        <section className="mx-auto max-w-6xl px-5 py-10">
          <h2 className="mb-6 font-[family-name:var(--st-font-display)] text-lg font-medium tracking-tight md:text-xl">
            {t('theme.minimal.home.newArrivalsTitle')}
          </h2>
          <div className={`grid gap-x-4 gap-y-10 md:gap-x-6 ${grid}`}>
            {fresh.slice(0, Number(opts.gridColumns) * 2).map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
