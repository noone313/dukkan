// bazaar theme - home: image hero with a floating info card, coloured category tiles, deal cards
'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, RotateCcw, ShieldCheck, Truck, Wallet } from 'lucide-react';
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
  cx,
  discountPct,
  effectivePrice,
  money,
  pName,
} from '../shared';
import { bazaarAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function bazaarOptions(store: StoreView) {
  const parsed = bazaarAppearanceSchema.safeParse(store.themeOptions?.bazaar ?? {});
  return parsed.success ? parsed.data : bazaarAppearanceSchema.parse({});
}

export function bazaarGrid(cols: '2' | '3' | '4') {
  if (cols === '2') return 'grid-cols-2';
  if (cols === '3') return 'grid-cols-2 md:grid-cols-3';
  return 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4';
}

/* ------------------------------------------------------------------ hero */

export function Hero({ store, locale, base, categories }: ThemeBaseProps) {
  const title = (locale === 'ar' ? store.heroTitleAr : store.heroTitleEn) ?? store.name;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  return (
    <section data-testid="hero" className="mx-auto max-w-7xl px-4 pt-4">
      <div className="relative overflow-hidden rounded-[calc(var(--st-radius)*1.6)] bg-[var(--st-fg)]">
        <ThemedImage
          src={store.heroImageUrl}
          alt={store.name}
          className="aspect-[16/11] w-full sm:aspect-[16/8] md:aspect-[21/7]"
          sizes="(max-width: 1280px) 100vw, 1216px"
          priority
          imgClassName="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--st-fg)_92%,transparent),color-mix(in_srgb,var(--st-fg)_25%,transparent))]"
        />
        <div className="absolute inset-0 flex items-end">
          <div className="w-full p-4 md:p-8">
            <div className="max-w-xl text-[var(--st-bg)]">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] opacity-75">
                {t(locale, 'سوقك اليومي', 'Your everyday marketplace')}
              </p>
              <h1 className="mt-2 font-[family-name:var(--st-font-display)] text-[24px] font-bold leading-[1.15] tracking-tight text-balance md:text-[40px]">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-2 line-clamp-2 max-w-md text-[12px] leading-6 opacity-80 md:text-[14px]">
                  {subtitle}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={`${base}/products`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-5 text-[13px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90"
                >
                  {t(locale, 'تسوّق الآن', 'Shop now')}
                  {locale === 'ar' ? <ArrowLeft className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
                </Link>
                {categories[0] ? (
                  <Link
                    href={`${base}/c/${categories[0].slug}`}
                    className="inline-flex min-h-11 items-center rounded-[var(--st-radius)] border border-[var(--st-bg)]/50 px-4 text-[13px] font-medium"
                  >
                    {locale === 'ar' ? categories[0].nameAr : categories[0].nameEn}
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-4 end-4 hidden w-64 rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-card)] p-4 text-[var(--st-fg)] shadow-[0_10px_30px_rgba(17,24,39,0.18)] lg:block">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--st-primary)]">
            {t(locale, 'لماذا تتسوق هنا', 'Why shop here')}
          </p>
          <ul className="mt-3 space-y-2.5 text-[12px]">
            <li className="flex items-center gap-2">
              <Truck className="size-4 text-[var(--st-primary)]" aria-hidden />
              {t(locale, 'توصيل لكل العراق', 'Delivery across Iraq')}
            </li>
            <li className="flex items-center gap-2">
              <Wallet className="size-4 text-[var(--st-primary)]" aria-hidden />
              {t(locale, 'دفع عند الاستلام', 'Cash on delivery')}
            </li>
            <li className="flex items-center gap-2">
              <RotateCcw className="size-4 text-[var(--st-primary)]" aria-hidden />
              {t(locale, 'إرجاع ضمن المدة', 'Returns within the window')}
            </li>
          </ul>
          <Link
            href={`${base}/products`}
            className="mt-4 inline-flex min-h-9 w-full items-center justify-center rounded-[calc(var(--st-radius)*0.7)] bg-[var(--st-primary)] text-[12px] font-medium text-[var(--st-primary-fg)]"
          >
            {t(locale, 'ابدأ التسوق', 'Start shopping')}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ categories */

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  if (!categories.length) return null;
  const tiles = [
    'bg-[var(--st-primary)] text-[var(--st-primary-fg)]',
    'bg-[var(--st-accent)] text-[var(--st-accent-fg)]',
    'bg-[color-mix(in_srgb,var(--st-primary)_78%,var(--st-fg))] text-[var(--st-primary-fg)]',
    'bg-[color-mix(in_srgb,var(--st-accent)_72%,var(--st-primary))] text-[var(--st-accent-fg)]',
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="font-[family-name:var(--st-font-display)] text-[18px] font-bold tracking-tight md:text-[22px]">
          {t(locale, 'تصفح الأقسام', 'Browse categories')}
        </h2>
        <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-[12px] font-medium text-[var(--st-primary)] hover:underline">
          {t(locale, 'عرض الكل', 'View all')}
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {categories.slice(0, 4).map((category, index) => (
          <Link
            key={category.id}
            href={`${base}/c/${category.slug}`}
            className={cx(
              'group flex min-h-[96px] flex-col justify-between rounded-[calc(var(--st-radius)*1.2)] p-4 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
              tiles[index % tiles.length],
            )}
          >
            <span className="text-[14px] font-semibold leading-tight">
              {locale === 'ar' ? category.nameAr : category.nameEn}
            </span>
            <span aria-hidden className="grid size-7 place-items-center rounded-full bg-[var(--st-bg)]/20">
              {locale === 'ar' ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- product card */

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const opts = bazaarOptions(store);
  const { current, original } = effectivePrice(product);
  const pct = discountPct(product);
  const soldOut = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  return (
    <article
      data-testid="product-card"
      data-card-style={opts.cardStyle}
      className={cx(
        'group flex flex-col overflow-hidden rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-card)] p-2.5 transition-shadow duration-300',
        opts.cardStyle === 'soft'
          ? 'shadow-[var(--st-shadow)] hover:shadow-[0_8px_24px_rgba(17,24,39,0.10)]'
          : 'border border-[var(--st-border)]',
      )}
    >
      <Link
        href={bestProductHref(base, product)}
        aria-label={pName(product, locale)}
        className="relative block overflow-hidden rounded-[calc(var(--st-radius)*0.9)] bg-[var(--st-band)]"
      >
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className="aspect-square w-full"
          sizes="(max-width: 768px) 50vw, 25vw"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        {pct ? (
          <span
            dir="ltr"
            data-testid="bazaar-discount-badge"
            className="absolute start-2 top-2 rounded-full bg-[var(--st-accent)] px-2 py-0.5 text-[10px] font-semibold text-[var(--st-accent-fg)]"
          >
            −{pct}%
          </span>
        ) : null}
        {soldOut ? (
          <span className="absolute inset-x-2 bottom-2 rounded-full bg-[color-mix(in_srgb,var(--st-fg)_78%,transparent)] py-1 text-center text-[10px] font-medium text-[var(--st-bg)]">
            {t(locale, 'نفد المخزون', 'Sold out')}
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col pt-2.5">
        <Link
          href={bestProductHref(base, product)}
          className="line-clamp-2 min-h-[2.7em] text-[12.5px] font-medium leading-[1.35] hover:text-[var(--st-primary)]"
        >
          {pName(product, locale)}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[15px] font-bold tabular-nums">{money(current, store.currency, locale)}</span>
          {original ? (
            <span className="text-[11px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span>
          ) : null}
        </div>
        {lowStock ? (
          <div className="mt-1.5">
            <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--st-primary)_15%,transparent)]">
              <span className="block h-full rounded-full bg-[var(--st-primary)]" style={{ width: `${(product.stock / 5) * 100}%` }} />
            </div>
            <p className="mt-1 text-[10.5px] font-medium text-[var(--st-primary)]">
              {t(locale, `متبقي ${product.stock} فقط`, `Only ${product.stock} left`)}
            </p>
          </div>
        ) : (
          <p className="mt-1 min-h-[1.2em] text-[10.5px] text-[var(--st-muted)]">
            {soldOut ? t(locale, 'غير متوفر حالياً', 'Currently unavailable') : ''}
          </p>
        )}
        <AddToCartButton
          slug={store.slug}
          productId={product.id}
          disabled={soldOut}
          label={soldOut ? t(locale, 'نفد المخزون', 'Sold out') : t(locale, 'أضف إلى السلة', 'Add to cart')}
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-[calc(var(--st-radius)*0.8)] bg-[var(--st-primary)] px-3 text-[12px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-9"
        />
      </div>
    </article>
  );
}

/* -------------------------------------------------------------- sections */

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  const opts = bazaarOptions(store);
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-5">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="font-[family-name:var(--st-font-display)] text-[18px] font-bold tracking-tight md:text-[22px]">
          {title}
        </h2>
        {viewAllHref ? (
          <Link href={viewAllHref} className="inline-flex min-h-8 items-center gap-1 text-[12px] font-medium text-[var(--st-primary)] hover:underline">
            {t(locale, 'عرض الكل', 'See more')}
            {locale === 'ar' ? <ArrowLeft className="size-3.5" aria-hidden /> : <ArrowRight className="size-3.5" aria-hidden />}
          </Link>
        ) : null}
      </div>
      <div className={`grid gap-3 ${bazaarGrid(opts.gridColumns)}`}>
        {products.slice(0, Number(opts.gridColumns) * 2).map((product) => (
          <ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
        ))}
      </div>
    </section>
  );
}

function ServiceRow({ locale }: { locale: 'ar' | 'en' }) {
  const items = [
    { icon: Truck, ar: 'توصيل لكل المحافظات', en: 'Delivery to every governorate' },
    { icon: Wallet, ar: 'دفع عند الاستلام', en: 'Cash on delivery' },
    { icon: RotateCcw, ar: 'إرجاع سهل', en: 'Easy returns' },
    { icon: ShieldCheck, ar: 'شراء آمن', en: 'Secure checkout' },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-3">
      <div className="grid grid-cols-2 gap-2 rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-card)] p-3 shadow-[var(--st-shadow)] md:grid-cols-4">
        {items.map((item) => (
          <div key={item.ar} className="flex min-h-12 items-center gap-2.5 px-1">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--st-primary)_10%,transparent)] text-[var(--st-primary)]">
              <item.icon className="size-4" aria-hidden />
            </span>
            <span className="text-[11.5px] font-medium leading-tight">{t(locale, item.ar, item.en)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const opts = bazaarOptions(store);
  const showcase = featured;
  const fresh = latest.filter((product) => !featured.some((item) => item.id === product.id));
  return (
    <div
      className="pb-6"
      data-testid="bazaar-home"
      data-grid-columns={opts.gridColumns}
      data-show-filters={String(opts.showFilters)}
      data-card-style={opts.cardStyle}
      data-header-tone={opts.headerTone}
    >
      {sections.includes('hero') ? (
        <Hero store={store} locale={locale} base={base} categories={categories} />
      ) : null}
      {sections.includes('categories') ? (
        <CategoryStrip store={store} locale={locale} base={base} categories={categories} />
      ) : null}
      <ServiceRow locale={locale} />
      {sections.includes('featured') && showcase.length > 0 ? (
        <Reveal>
          <ProductGridSection
            store={store}
            locale={locale}
            base={base}
            categories={categories}
            products={showcase}
            title={t(locale, 'عروض مختارة', 'Selected deals')}
            viewAllHref={viewAllHref}
          />
        </Reveal>
      ) : null}
      {sections.includes('newArrivals') && fresh.length > 0 ? (
        <Reveal>
          <ProductGridSection
            store={store}
            locale={locale}
            base={base}
            categories={categories}
            products={fresh}
            title={t(locale, 'وصل حديثاً', 'New arrivals')}
            viewAllHref={viewAllHref}
          />
        </Reveal>
      ) : null}
    </div>
  );
}
