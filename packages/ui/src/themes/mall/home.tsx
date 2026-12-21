// mall theme - home: promo banner + bento, circular categories, scrollable product rows
'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Sparkles, Ticket, Truck } from 'lucide-react';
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
import { mallAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function mallOptions(store: StoreView) {
  const parsed = mallAppearanceSchema.safeParse(store.themeOptions?.mall ?? {});
  return parsed.success ? parsed.data : mallAppearanceSchema.parse({});
}

export function mallGrid(cols: '2' | '3' | '4') {
  if (cols === '2') return 'grid-cols-2';
  if (cols === '3') return 'grid-cols-2 md:grid-cols-3';
  return 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4';
}

function Arrow({ locale, className }: { locale: 'ar' | 'en'; className?: string }) {
  return locale === 'ar' ? <ArrowLeft className={className} aria-hidden /> : <ArrowRight className={className} aria-hidden />;
}

export function Hero({ store, locale, base }: ThemeBaseProps) {
  const title = (locale === 'ar' ? store.heroTitleAr : store.heroTitleEn) ?? store.name;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  return (
    <section data-testid="hero" className="mx-auto max-w-7xl px-4 pt-4">
      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <div className="relative flex min-h-[260px] items-end overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-fg)] p-5 md:min-h-[320px] md:p-8">
          <ThemedImage src={store.heroImageUrl} alt={store.name} className="absolute inset-0" sizes="(max-width: 1024px) 100vw, 66vw" priority imgClassName="object-cover opacity-70" />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--st-fg)_86%,transparent),color-mix(in_srgb,var(--st-fg)_18%,transparent))]" />
          <div className="relative max-w-xl text-[var(--st-bg)]">
            <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] opacity-75">{t(locale, 'عروض الأسبوع', 'This week')}</p>
            <h1 className="mt-2 font-[family-name:var(--st-font-display)] text-[25px] font-bold leading-[1.15] text-balance md:text-[38px]">{title}</h1>
            {subtitle ? <p className="mt-2 line-clamp-2 max-w-md text-[12px] leading-6 opacity-80 md:text-[13px]">{subtitle}</p> : null}
            <Link href={`${base}/products`} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[8px] bg-[var(--st-primary)] px-5 text-[13px] font-medium text-[var(--st-primary-fg)]">
              {t(locale, 'تسوّق الآن', 'Shop now')}
              <Arrow locale={locale} className="size-4" />
            </Link>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <Link href={`${base}/products`} className="flex min-h-[120px] flex-col justify-between rounded-[var(--st-radius)] bg-[var(--st-primary)] p-4 text-[var(--st-primary-fg)]">
            <Ticket className="size-6" aria-hidden />
            <div>
              <p className="text-[15px] font-bold">{t(locale, 'خصومات مختارة', 'Selected discounts')}</p>
              <p className="mt-0.5 text-[11px] opacity-80">{t(locale, 'أسعار أقل على منتجات كثيرة', 'Lower prices on many products')}</p>
            </div>
          </Link>
          <div className="flex min-h-[120px] flex-col justify-between rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4">
            <Truck className="size-6 text-[var(--st-primary)]" aria-hidden />
            <div>
              <p className="text-[15px] font-bold">{t(locale, 'توصيل لكل العراق', 'Delivery across Iraq')}</p>
              <p className="mt-0.5 text-[11px] text-[var(--st-muted)]">{t(locale, 'ادفع عند الاستلام', 'Cash on delivery')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CategoryStrip({ store, locale, base, categories }: ThemeBaseProps) {
  const opts = mallOptions(store);
  if (!categories.length || !opts.showCategoryCircles) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-5">
      <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3">
        <div className="flex items-center justify-between gap-3 px-1 pb-2">
          <h2 className="font-[family-name:var(--st-font-display)] text-[15px] font-bold">{t(locale, 'تسوّق حسب القسم', 'Shop by category')}</h2>
          <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-[11.5px] font-medium text-[var(--st-primary)] hover:underline">
            {t(locale, 'عرض الكل', 'View all')}
          </Link>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {categories.map((category) => (
            <Link key={category.id} href={`${base}/c/${category.slug}`} className="group flex min-w-[84px] flex-1 flex-col items-center gap-2 rounded-[10px] p-2 transition-colors hover:bg-[var(--st-band)]">
              <span className="grid size-[58px] place-items-center overflow-hidden rounded-full bg-[var(--st-band)] ring-1 ring-[var(--st-border)]">
                {category.imageUrl ? (
                  <ThemedImage src={category.imageUrl} alt={locale === 'ar' ? category.nameAr : category.nameEn} className="size-full" sizes="58px" imgClassName="transition-transform duration-300 group-hover:scale-105" />
                ) : (
                  <span className="font-[family-name:var(--st-font-display)] text-lg font-bold text-[var(--st-primary)]">
                    {(locale === 'ar' ? category.nameAr : category.nameEn).slice(0, 1)}
                  </span>
                )}
              </span>
              <span className="w-full truncate text-center text-[11px] font-medium">{locale === 'ar' ? category.nameAr : category.nameEn}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const { current, original } = effectivePrice(product);
  const pct = discountPct(product);
  const soldOut = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  return (
    <article data-testid="product-card" className="group flex h-full flex-col overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-2 transition-shadow duration-300 hover:shadow-[var(--st-shadow)]">
      <Link href={bestProductHref(base, product)} aria-label={pName(product, locale)} className="relative block overflow-hidden rounded-[8px] bg-[var(--st-band)]">
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className="aspect-square w-full"
          sizes="(max-width: 768px) 50vw, 25vw"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        {pct ? (
          <span dir="ltr" className="absolute start-1.5 top-1.5 rounded-[4px] bg-[var(--st-accent)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--st-accent-fg)]">
            −{pct}%
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col px-1 pt-2">
        <Link href={bestProductHref(base, product)} className="line-clamp-2 min-h-[2.7em] text-[12px] leading-[1.35] hover:text-[var(--st-primary)]">
          {pName(product, locale)}
        </Link>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-[14px] font-bold tabular-nums">{money(current, store.currency, locale)}</span>
          {original ? <span className="text-[10.5px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span> : null}
        </div>
        <p className={`mt-0.5 min-h-[1.1em] text-[10px] ${lowStock ? 'text-[var(--st-accent)]' : 'text-[var(--st-muted)]'}`}>
          {lowStock ? t(locale, `متبقي ${product.stock}`, `${product.stock} left`) : soldOut ? t(locale, 'نفد', 'Sold out') : ''}
        </p>
        <AddToCartButton
          slug={store.slug}
          productId={product.id}
          disabled={soldOut}
          label={soldOut ? t(locale, 'نفد المخزون', 'Sold out') : t(locale, 'أضف للسلة', 'Add to cart')}
          className="mt-1.5 inline-flex min-h-11 w-full items-center justify-center rounded-[6px] bg-[var(--st-primary)] px-2 text-[11.5px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-9"
        />
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  const opts = mallOptions(store);
  if (!products.length) return null;
  const shown = products.slice(0, 8);
  return (
    <section className="mx-auto max-w-7xl px-4 py-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--st-font-display)] text-[16px] font-bold md:text-[19px]">{title}</h2>
        {viewAllHref ? (
          <Link href={viewAllHref} className="inline-flex min-h-8 items-center gap-1 text-[11.5px] font-medium text-[var(--st-primary)] hover:underline">
            {t(locale, 'عرض الكل', 'See more')}
            {locale === 'ar' ? <ChevronLeft className="size-3.5" aria-hidden /> : <ChevronRight className="size-3.5" aria-hidden />}
          </Link>
        ) : null}
      </div>

      {opts.rowStyle === 'grid' ? (
        <div className={`grid gap-2.5 ${mallGrid(opts.gridColumns)}`}>
          {shown.map((product) => (
            <ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
          ))}
        </div>
      ) : (
        <div className="relative">
          <div className="flex snap-x gap-2.5 overflow-x-auto pb-2">
            {shown.map((product) => (
              <div key={product.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23.5%]">
                <ProductCard store={store} locale={locale} base={base} categories={categories} product={product} />
              </div>
            ))}
          </div>
          <span aria-hidden className="pointer-events-none absolute inset-y-0 end-0 hidden w-10 bg-[linear-gradient(to_left,var(--st-bg),transparent)] md:block" />
        </div>
      )}
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const opts = mallOptions(store);
  const showcase = featured;
  const fresh = latest.filter((product) => !featured.some((item) => item.id === product.id));
  return (
    <div
      data-testid="mall-home"
      data-grid-columns={opts.gridColumns}
      data-show-category-circles={String(opts.showCategoryCircles)}
      data-row-style={opts.rowStyle}
      className="pb-6"
    >
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}
      {sections.includes('categories') ? <CategoryStrip store={store} locale={locale} base={base} categories={categories} /> : null}
      {sections.includes('featured') && showcase.length > 0 ? (
        <ProductGridSection store={store} locale={locale} base={base} categories={categories} products={showcase} title={t(locale, 'أكثر ما يُطلب', 'Popular right now')} viewAllHref={viewAllHref} />
      ) : null}
      <section className="mx-auto max-w-7xl px-4 py-3">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Link href={`${base}/products`} className="flex min-h-[96px] items-center gap-4 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-5 py-4 text-[var(--st-primary-fg)]">
            <Sparkles className="size-7 shrink-0" aria-hidden />
            <span>
              <span className="block text-[15px] font-bold">{t(locale, 'اكتشف الجديد', 'Discover new')}</span>
              <span className="block text-[11px] opacity-80">{t(locale, 'أحدث ما وصل المتجر', 'The latest arrivals')}</span>
            </span>
            <Arrow locale={locale} className="ms-auto size-5" />
          </Link>
          <Link href={`${base}/products`} className="flex min-h-[96px] items-center gap-4 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-5 py-4">
            <Ticket className="size-7 shrink-0 text-[var(--st-accent)]" aria-hidden />
            <span>
              <span className="block text-[15px] font-bold">{t(locale, 'كل العروض', 'All offers')}</span>
              <span className="block text-[11px] text-[var(--st-muted)]">{t(locale, 'خصومات على أقسام مختلفة', 'Discounts across categories')}</span>
            </span>
            <Arrow locale={locale} className="ms-auto size-5 text-[var(--st-muted)]" />
          </Link>
        </div>
      </section>
      {sections.includes('newArrivals') && fresh.length > 0 ? (
        <ProductGridSection store={store} locale={locale} base={base} categories={categories} products={fresh} title={t(locale, 'وصل حديثاً', 'New arrivals')} viewAllHref={viewAllHref} />
      ) : null}
    </div>
  );
}
