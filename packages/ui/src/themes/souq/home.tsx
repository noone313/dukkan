// souq theme - home: promo hero, category rail, dense product cards and a trust strip
'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, RotateCcw, ShieldCheck, Star, Truck, Wallet } from 'lucide-react';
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
import { souqAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function souqOptions(store: StoreView) {
  const parsed = souqAppearanceSchema.safeParse(store.themeOptions?.souq ?? {});
  return parsed.success ? parsed.data : souqAppearanceSchema.parse({});
}

export function souqGrid(cols: '2' | '3' | '4') {
  if (cols === '2') return 'grid-cols-2';
  if (cols === '3') return 'grid-cols-2 md:grid-cols-3';
  return 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4';
}

/* ------------------------------------------------------------------ hero */

export function Hero({ store, locale, base }: ThemeBaseProps) {
  const title = (locale === 'ar' ? store.heroTitleAr : store.heroTitleEn) ?? store.name;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  return (
    <section data-testid="hero" className="mx-auto max-w-7xl px-4 pt-4 md:pt-6">
      <div className="grid gap-3 md:grid-cols-[1.65fr_1fr]">
        <div className="relative overflow-hidden rounded-[calc(var(--st-radius)*1.4)] bg-[var(--st-band)] p-5 md:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -end-20 -top-24 size-64 rounded-full bg-[color-mix(in_srgb,var(--st-primary)_14%,transparent)] blur-2xl"
          />
          <div className="relative grid items-center gap-5 md:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--st-primary)] px-3 py-1 text-[10px] font-semibold text-[var(--st-primary-fg)]">
                <Star className="size-3 fill-current" aria-hidden />
                {t(locale, 'مختارات السوق', 'Market picks')}
              </span>
              <h1 className="mt-4 font-[family-name:var(--st-font-display)] text-[26px] font-semibold leading-[1.15] tracking-tight text-balance md:text-[40px]">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-3 max-w-md text-[13px] leading-6 text-[var(--st-muted)] md:text-[14px]">
                  {subtitle}
                </p>
              ) : null}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Link
                  href={`${base}/products`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-5 text-[13px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90"
                >
                  {t(locale, 'تسوّق الآن', 'Shop now')}
                  {locale === 'ar' ? <ArrowLeft className="size-4" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
                </Link>
                <Link
                  href={`${base}/products`}
                  className="inline-flex min-h-11 items-center rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-5 text-[13px] font-medium"
                >
                  {t(locale, 'تصفح الأقسام', 'Browse categories')}
                </Link>
              </div>
            </div>
            <div className="relative">
              <ThemedImage
                src={store.heroImageUrl}
                alt={store.name}
                className="aspect-[4/3] w-full rounded-[var(--st-radius)] md:aspect-square"
                sizes="(max-width: 768px) 100vw, 40vw"
                priority
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
          <Link
            href={`${base}/products`}
            className="group relative flex min-h-[118px] flex-col justify-between overflow-hidden rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-primary)] p-4 text-[var(--st-primary-fg)] md:p-5"
          >
            <span className="text-[10px] font-medium uppercase tracking-[0.16em] opacity-80">
              {t(locale, 'عروض اليوم', 'Today deals')}
            </span>
            <span className="font-[family-name:var(--st-font-display)] text-[15px] font-semibold leading-tight md:text-[20px]">
              {t(locale, 'خصومات تصل إلى نصف السعر', 'Up to half price')}
            </span>
            {locale === 'ar' ? (
              <ArrowLeft
                aria-hidden
                className="size-5 transition-transform duration-300 group-hover:-translate-x-1 motion-reduce:transition-none"
              />
            ) : (
              <ArrowRight
                aria-hidden
                className="size-5 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
              />
            )}
          </Link>
          <div className="flex min-h-[118px] flex-col justify-center gap-3 rounded-[calc(var(--st-radius)*1.2)] border border-[var(--st-border)] bg-[var(--st-card)] p-4 md:p-5">
            <span className="grid size-10 place-items-center rounded-full bg-[color-mix(in_srgb,var(--st-primary)_10%,transparent)] text-[var(--st-primary)]">
              <Truck className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-[13px] font-semibold md:text-[14px]">{t(locale, 'توصيل لكل العراق', 'Delivery across Iraq')}</p>
              <p className="mt-1 hidden text-[11.5px] leading-5 text-[var(--st-muted)] sm:block">
                {t(locale, 'اطلب اليوم ويصلك طلبك أينما كنت.', 'Order today, wherever you are.')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ categories */

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  if (!categories.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-7">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="font-[family-name:var(--st-font-display)] text-[17px] font-semibold tracking-tight md:text-[20px]">
          {t(locale, 'تسوّق حسب القسم', 'Shop by category')}
        </h2>
        <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-[12px] font-medium text-[var(--st-primary)] hover:underline">
          {t(locale, 'كل الأقسام', 'All categories')}
        </Link>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {categories.slice(0, 6).map((category) => (
          <Link
            key={category.id}
            href={`${base}/c/${category.slug}`}
            className="group flex flex-col items-center gap-2 rounded-[var(--st-radius)] border border-transparent p-2 transition-colors hover:border-[var(--st-border)] hover:bg-[var(--st-card)]"
          >
            <span className="grid size-[74px] place-items-center overflow-hidden rounded-full bg-[var(--st-band)] ring-1 ring-[var(--st-border)] transition-shadow group-hover:shadow-[var(--st-shadow)] md:size-[86px]">
              {category.imageUrl ? (
                <ThemedImage
                  src={category.imageUrl}
                  alt={locale === 'ar' ? category.nameAr : category.nameEn}
                  className="size-full"
                  sizes="86px"
                  imgClassName="transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <span className="font-[family-name:var(--st-font-display)] text-xl font-semibold text-[var(--st-primary)]">
                  {(locale === 'ar' ? category.nameAr : category.nameEn).slice(0, 1)}
                </span>
              )}
            </span>
            <span className="max-w-full truncate text-center text-[12px] font-medium">
              {locale === 'ar' ? category.nameAr : category.nameEn}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- product card */

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const opts = souqOptions(store);
  const { current, original } = effectivePrice(product);
  const pct = discountPct(product);
  const soldOut = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  return (
    <article
      data-testid="product-card"
      data-card-style={opts.cardStyle}
      className={
        opts.cardStyle === 'bordered'
          ? 'group flex flex-col overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-2.5 transition-shadow duration-300 hover:shadow-[0_8px_24px_rgba(31,26,23,0.08)]'
          : 'group flex flex-col overflow-hidden rounded-[var(--st-radius)] bg-transparent p-0'
      }
    >
      <Link
        href={bestProductHref(base, product)}
        aria-label={pName(product, locale)}
        className="relative block overflow-hidden rounded-[calc(var(--st-radius)*0.8)] bg-[var(--st-band)]"
      >
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className="aspect-square w-full"
          sizes="(max-width: 768px) 50vw, 25vw"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        {pct && opts.showDiscountBadge ? (
          <span
            data-testid="souq-discount-badge"
            dir="ltr"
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
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-[calc(var(--st-radius)*0.8)] bg-[var(--st-primary)] px-3 text-[12px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-9"
        />
      </div>
    </article>
  );
}

/* ------------------------------------------------------------- sections */

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  const opts = souqOptions(store);
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[17px] font-semibold tracking-tight md:text-[20px]">
          <span aria-hidden className="h-5 w-1 rounded-full bg-[var(--st-primary)]" />
          {title}
        </h2>
        {viewAllHref ? (
          <Link href={viewAllHref} className="inline-flex min-h-8 items-center text-[12px] font-medium text-[var(--st-primary)] hover:underline">
            {t(locale, 'عرض الكل', 'View all')}
          </Link>
        ) : null}
      </div>
      <div className={`grid gap-3 ${souqGrid(opts.gridColumns)}`}>
        {products.slice(0, Number(opts.gridColumns) * 2).map((product) => (
          <ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
        ))}
      </div>
    </section>
  );
}

function TrustStrip({ locale }: { locale: 'ar' | 'en' }) {
  const items = [
    { icon: Truck, ar: 'توصيل سريع', en: 'Fast delivery', descAr: 'لكل المحافظات', descEn: 'All governorates' },
    { icon: RotateCcw, ar: 'إرجاع سهل', en: 'Easy returns', descAr: 'خلال مدة الإرجاع', descEn: 'Within the return window' },
    { icon: ShieldCheck, ar: 'شراء آمن', en: 'Secure checkout', descAr: 'بياناتك محمية', descEn: 'Your data stays safe' },
    { icon: Wallet, ar: 'دفع عند الاستلام', en: 'Cash on delivery', descAr: 'ادفع عند وصول الطلب', descEn: 'Pay when it arrives' },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-3">
      <div className="grid grid-cols-2 gap-2 rounded-[calc(var(--st-radius)*1.2)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 md:grid-cols-4">
        {items.map((item) => (
          <div key={item.ar} className="flex items-center gap-3 rounded-[var(--st-radius)] px-2 py-2">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--st-primary)_9%,transparent)] text-[var(--st-primary)]">
              <item.icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12px] font-semibold">{t(locale, item.ar, item.en)}</span>
              <span className="block truncate text-[10.5px] text-[var(--st-muted)]">{t(locale, item.descAr, item.descEn)}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const opts = souqOptions(store);
  // Never duplicate the same product in two sections: featured first, then the rest.
  const showcase = featured;
  const fresh = latest.filter((product) => !featured.some((item) => item.id === product.id));
  return (
    <div
      className="pb-8"
      data-testid="souq-home"
      data-grid-columns={opts.gridColumns}
      data-show-filters={String(opts.showFilters)}
      data-card-style={opts.cardStyle}
      data-show-discount-badge={String(opts.showDiscountBadge)}
    >
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}
      {sections.includes('categories') ? (
        <CategoryStrip store={store} locale={locale} base={base} categories={categories} />
      ) : null}
      <TrustStrip locale={locale} />
      {sections.includes('featured') && showcase.length > 0 ? (
        <Reveal>
          <ProductGridSection
            store={store}
            locale={locale}
            base={base}
            categories={categories}
            products={showcase}
            title={t(locale, 'أكثر ما يُطلب', 'Popular right now')}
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
      <section className="mx-auto max-w-7xl px-4 py-4">
        <div className="flex flex-col items-start justify-between gap-4 rounded-[calc(var(--st-radius)*1.4)] bg-[var(--st-fg)] px-6 py-7 text-[var(--st-bg)] sm:flex-row sm:items-center">
          <div>
            <p className="font-[family-name:var(--st-font-display)] text-[18px] font-semibold">
              {t(locale, 'جاهز تتسوق؟ كل الأقسام بانتظارك', 'Ready to shop? Every category is waiting')}
            </p>
            <p className="mt-1 text-[12px] opacity-75">
              {t(locale, 'تصفح المنتجات، أضف للسلة، وادفع عند الاستلام.', 'Browse, add to cart, and pay on delivery.')}
            </p>
          </div>
          <Link
            href={`${base}/products`}
            className="inline-flex min-h-11 items-center rounded-[var(--st-radius)] bg-[var(--st-primary)] px-5 text-[13px] font-medium text-[var(--st-primary-fg)]"
          >
            {t(locale, 'ابدأ التسوق', 'Start shopping')}
          </Link>
        </div>
      </section>
    </div>
  );
}
