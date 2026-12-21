// oasis theme - home: navy hero, promise list, category table and hairline product grid
'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, Plus, RotateCcw, Truck, Wallet } from 'lucide-react';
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
import { oasisAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function oasisOptions(store: StoreView) {
  const parsed = oasisAppearanceSchema.safeParse(store.themeOptions?.oasis ?? {});
  return parsed.success ? parsed.data : oasisAppearanceSchema.parse({});
}

export function oasisGrid(cols: '2' | '3' | '4') {
  if (cols === '2') return 'grid-cols-2';
  if (cols === '3') return 'grid-cols-2 md:grid-cols-3';
  return 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4';
}

export function oasisGridFrame(style: 'table' | 'gallery') {
  return style === 'table'
    ? 'relative gap-0 overflow-hidden rounded-[12px] border-s border-t border-[var(--st-border)] [&>*]:border-b [&>*]:border-e [&>*]:border-[var(--st-border)] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-[var(--st-border)] before:pointer-events-none before:absolute before:inset-y-0 before:end-0 before:w-px before:bg-[var(--st-border)]'
    : 'gap-4';
}

/* ------------------------------------------------------------------ hero */

export function Hero({ store, locale, base }: ThemeBaseProps) {
  const opts = oasisOptions(store);
  const title = (locale === 'ar' ? store.heroTitleAr : store.heroTitleEn) ?? store.name;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  const cta = (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href={`${base}/products`}
        className={`inline-flex min-h-11 items-center gap-2 bg-[var(--st-primary)] px-6 text-[13px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90`}
      >
        {t(locale, 'تسوّق الآن', 'Shop now')}
        {locale === 'ar' ? <ArrowLeft className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
      </Link>
      <Link
        href={`${base}/products`}
        className={`inline-flex min-h-11 items-center border border-current px-5 text-[13px]`}
      >
        {t(locale, 'كل الأقسام', 'All categories')}
      </Link>
    </div>
  );

  if (opts.heroLayout === 'split') {
    return (
      <section data-testid="hero" className="mx-auto max-w-7xl px-4 pt-5">
        <div className="grid overflow-hidden rounded-[16px] border border-[var(--st-border)] md:grid-cols-2">
          <div className="flex flex-col justify-center gap-4 bg-[var(--st-bg)] p-6 md:p-10">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--st-muted)]">
              {t(locale, 'مساحة هادئة للتسوق', 'A quiet place to shop')}
            </p>
            <h1 className="font-[family-name:var(--st-font-display)] text-[30px] font-light leading-[1.12] tracking-tight text-balance md:text-[46px]">
              {title}
            </h1>
            {subtitle ? <p className="max-w-md text-[13px] leading-6 text-[var(--st-muted)] md:text-[14px]">{subtitle}</p> : null}
            {cta}
          </div>
          <ThemedImage
            src={store.heroImageUrl}
            alt={store.name}
            className="aspect-[4/3] w-full md:aspect-auto md:min-h-[380px]"
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
          />
        </div>
      </section>
    );
  }

  return (
    <section data-testid="hero" className="mx-auto max-w-7xl px-4 pt-5">
      <div className="relative flex min-h-[380px] items-end overflow-hidden rounded-[16px] bg-[var(--st-fg)] p-6 md:min-h-[480px] md:p-10">
        {store.heroImageUrl ? (
          <ThemedImage
            src={store.heroImageUrl}
            alt={store.name}
            className="absolute inset-0"
            sizes="100vw"
            priority
            imgClassName="object-cover opacity-55"
          />
        ) : null}
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--st-fg)_90%,transparent),color-mix(in_srgb,var(--st-fg)_30%,transparent))]"
        />
        <div className="relative max-w-2xl text-[var(--st-bg)]">
          <p className="text-[11px] uppercase tracking-[0.2em] opacity-70">
            {t(locale, 'مساحة هادئة للتسوق', 'A quiet place to shop')}
          </p>
          <h1 className="mt-3 font-[family-name:var(--st-font-display)] text-[30px] font-light leading-[1.1] tracking-tight text-balance md:text-[52px]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-4 max-w-lg text-[13px] leading-6 opacity-80 md:text-[15px]">{subtitle}</p>
          ) : null}
          <div className="mt-6">{cta}</div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- promises */

function PromiseList({ locale }: { locale: 'ar' | 'en' }) {
  const items = [
    { icon: Truck, ar: 'توصيل لكل المحافظات', en: 'Delivery to every governorate' },
    { icon: RotateCcw, ar: 'إرجاع ضمن المدة المعلنة', en: 'Returns within the stated window' },
    { icon: Wallet, ar: 'دفع عند الاستلام متاح', en: 'Cash on delivery available' },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 md:py-14">
      <div className="grid gap-8 md:grid-cols-[0.9fr_1.1fr] md:gap-16">
        <h2 className="font-[family-name:var(--st-font-display)] text-[26px] font-light leading-[1.15] tracking-tight text-balance md:text-[38px]">
          {t(locale, 'ثلاثة وعود مع كل طلب', 'Three promises with every order')}
        </h2>
        <ul className="divide-y divide-[var(--st-border)] border-y border-[var(--st-border)]">
          {items.map((item) => (
            <li key={item.ar} className="flex items-center gap-4 py-4">
              <item.icon className="size-5 shrink-0 text-[var(--st-primary)]" aria-hidden />
              <span className="flex-1 text-[14px]">{t(locale, item.ar, item.en)}</span>
              <span aria-hidden className="grid size-8 place-items-center rounded-full border border-[var(--st-border)]">
                <Plus className="size-4" aria-hidden />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ categories */

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  if (!categories.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-4">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="font-[family-name:var(--st-font-display)] text-[24px] font-light tracking-tight md:text-[32px]">
          {t(locale, 'تسوّق حسب القسم', 'Shop by category')}
        </h2>
        <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-[12px] font-medium text-[var(--st-primary)] hover:underline">
          {t(locale, 'عرض الكل', 'View all')}
        </Link>
      </div>
      <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 ${oasisGridFrame('table')}`}>
        {categories.slice(0, 8).map((category) => (
          <Link
            key={category.id}
            href={`${base}/c/${category.slug}`}
            className="group flex min-h-[76px] items-center gap-3 bg-[var(--st-card)] p-3 transition-colors hover:bg-[var(--st-band)]"
          >
            <span className="size-12 shrink-0 overflow-hidden rounded-[10px] bg-[var(--st-band)]">
              {category.imageUrl ? (
                <ThemedImage
                  src={category.imageUrl}
                  alt={locale === 'ar' ? category.nameAr : category.nameEn}
                  className="size-full"
                  sizes="48px"
                />
              ) : (
                <span className="grid size-full place-items-center font-[family-name:var(--st-font-display)] text-lg text-[var(--st-primary)]">
                  {(locale === 'ar' ? category.nameAr : category.nameEn).slice(0, 1)}
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
              {locale === 'ar' ? category.nameAr : category.nameEn}
            </span>
            <ArrowLeft className="size-4 shrink-0 text-[var(--st-muted)] transition-transform group-hover:-translate-x-0.5 rtl:block ltr:hidden" aria-hidden />
            <ArrowRight className="hidden size-4 shrink-0 text-[var(--st-muted)] transition-transform group-hover:translate-x-0.5 ltr:block" aria-hidden />
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- product card */

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const opts = oasisOptions(store);
  const { current, original } = effectivePrice(product);
  const pct = discountPct(product);
  const soldOut = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  return (
    <article
      data-testid="product-card"
      data-grid-style={opts.gridStyle}
      className={cx(
        'group flex flex-col bg-[var(--st-card)]',
        opts.gridStyle === 'table'
          ? 'p-3 md:p-4'
          : 'rounded-[12px] border border-[var(--st-border)] p-3',
      )}
    >
      <Link
        href={bestProductHref(base, product)}
        aria-label={pName(product, locale)}
        className="relative block overflow-hidden rounded-[10px] bg-[var(--st-band)]"
      >
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className="aspect-square w-full"
          sizes="(max-width: 768px) 50vw, 25vw"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        {soldOut ? (
          <span className="absolute inset-x-2 bottom-2 rounded-[4px] bg-[color-mix(in_srgb,var(--st-fg)_78%,transparent)] py-1 text-center text-[10px] font-medium text-[var(--st-bg)]">
            {t(locale, 'نفد المخزون', 'Sold out')}
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col pt-3">
        <Link
          href={bestProductHref(base, product)}
          className="line-clamp-2 min-h-[2.7em] text-[13px] leading-[1.35] hover:text-[var(--st-primary)]"
        >
          {pName(product, locale)}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[15px] font-semibold tabular-nums">{money(current, store.currency, locale)}</span>
          {original ? (
            <span className="text-[11px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span>
          ) : null}
          {pct ? (
            <span dir="ltr" className="text-[11px] font-medium text-[var(--st-primary)]">
              −{pct}%
            </span>
          ) : null}
        </div>
        <p className={`mt-1 min-h-[1.2em] text-[10.5px] ${lowStock ? 'font-medium text-[var(--st-primary)]' : 'text-[var(--st-muted)]'}`}>
          {lowStock
            ? t(locale, `متبقي ${product.stock} فقط`, `Only ${product.stock} left`)
            : soldOut
              ? t(locale, 'غير متوفر حالياً', 'Currently unavailable')
              : ''}
        </p>
        <AddToCartButton
          slug={store.slug}
          productId={product.id}
          disabled={soldOut}
          label={soldOut ? t(locale, 'نفد المخزون', 'Sold out') : t(locale, 'أضف إلى السلة', 'Add to cart')}
          className={`mt-2 inline-flex min-h-11 w-full items-center justify-center border border-[var(--st-border)] px-3 text-[12px] font-medium transition-colors hover:border-[var(--st-primary)] hover:text-[var(--st-primary)] disabled:cursor-not-allowed disabled:opacity-40`}
        />
      </div>
    </article>
  );
}

/* -------------------------------------------------------------- sections */

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  const opts = oasisOptions(store);
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-[family-name:var(--st-font-display)] text-[26px] font-light tracking-tight md:text-[36px]">
          {title}
        </h2>
        {viewAllHref ? (
          <Link href={viewAllHref} className="inline-flex min-h-8 items-center gap-1.5 text-[12px] font-medium text-[var(--st-primary)] hover:underline">
            {t(locale, 'عرض الكل', 'View all')}
            {locale === 'ar' ? <ArrowLeft className="size-3.5" aria-hidden /> : <ArrowRight className="size-3.5" aria-hidden />}
          </Link>
        ) : null}
      </div>
      <div className={`grid ${oasisGrid(opts.gridColumns)} ${oasisGridFrame(opts.gridStyle)}`}>
        {products.slice(0, Number(opts.gridColumns) * 2).map((product) => (
          <ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
        ))}
      </div>
    </section>
  );
}

function TrustBand({ locale, base }: ThemeBaseProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid items-center gap-6 rounded-[16px] bg-[var(--st-accent)] px-6 py-10 text-[var(--st-accent-fg)] md:grid-cols-[1.3fr_0.7fr] md:px-12">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] opacity-70">
            {t(locale, 'وضوح من الطلب للتسليم', 'Clear from order to delivery')}
          </p>
          <h2 className="mt-3 font-[family-name:var(--st-font-display)] text-[26px] font-light leading-tight tracking-tight md:text-[36px]">
            {t(locale, 'كل منتج بصورة وسعر ومخزون واضح', 'Every product with a clear photo, price and stock')}
          </h2>
        </div>
        <div className="flex md:justify-end">
          <Link
            href={`${base}/products`}
            className="inline-flex min-h-11 items-center gap-2 rounded-[4px] bg-[var(--st-bg)] px-6 text-[13px] font-medium text-[var(--st-fg)] transition-opacity hover:opacity-90"
          >
            {t(locale, 'ابدأ التسوق', 'Start shopping')}
            {locale === 'ar' ? <ArrowLeft className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const opts = oasisOptions(store);
  const showcase = featured;
  const fresh = latest.filter((product) => !featured.some((item) => item.id === product.id));
  return (
    <div
      className="pb-6"
      data-testid="oasis-home"
      data-grid-columns={opts.gridColumns}
      data-grid-style={opts.gridStyle}
      data-hero-style={opts.heroLayout}
      data-show-filters={String(opts.showFilters)}
    >
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}
      <PromiseList locale={locale} />
      {sections.includes('categories') ? (
        <CategoryStrip store={store} locale={locale} base={base} categories={categories} />
      ) : null}
      {sections.includes('featured') && showcase.length > 0 ? (
        <Reveal>
          <ProductGridSection
            store={store}
            locale={locale}
            base={base}
            categories={categories}
            products={showcase}
            title={t(locale, 'مختارات المتجر', 'Store picks')}
            viewAllHref={viewAllHref}
          />
        </Reveal>
      ) : null}
      <TrustBand store={store} locale={locale} base={base} categories={categories} />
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
