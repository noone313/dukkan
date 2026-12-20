// FIX: boutique theme - home sections (Hero, CategoryStrip, ProductCard, ProductGridSection, Home)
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
  Reveal,
  ThemedImage,
  bestProductHref,
  cx,
  effectivePrice,
  money,
  pName,
} from '../shared';
import { boutiqueAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

// FIX: read boutique themeOptions (heroStyle, cardHover, showQuickAdd) with safe defaults
export function boutiqueOptions(store: StoreView) {
  const parsed = boutiqueAppearanceSchema.safeParse(store.themeOptions?.boutique ?? {});
  return parsed.success ? parsed.data : boutiqueAppearanceSchema.parse({});
}

export function Hero({ store, locale, base }: ThemeBaseProps) {
  const opts = boutiqueOptions(store);
  const title = locale === 'ar' ? store.heroTitleAr : store.heroTitleEn;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  if (opts.heroStyle === 'split') {
    return (
      <section className="grid bg-[var(--st-bg)] md:min-h-[82vh] md:grid-cols-2" data-testid="hero" data-hero-style="split">
        <div className="flex items-center justify-center px-8 py-20 text-center md:px-16">
          <Reveal className="max-w-md">
            <p className="mb-6 text-[10px] tracking-[0.4em] uppercase text-[var(--st-muted)]">
              {t(locale, 'المجموعة الجديدة', 'The new collection')}
            </p>
            <h1 className="font-[family-name:var(--st-font-display)] text-5xl leading-[1.08] tracking-tight text-balance md:text-7xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mx-auto mt-7 max-w-sm text-[15px] leading-8 text-[var(--st-muted)]">{subtitle}</p>
            ) : null}
            <Link href={`${base}/products`} className="st-underline mt-10 inline-flex items-center gap-2 text-[11px] tracking-[0.3em] uppercase">
              {t(locale, 'اكتشف المجموعة', 'Discover the collection')}
              <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.4} />
            </Link>
          </Reveal>
        </div>
        <div className="relative min-h-[60vh] overflow-hidden bg-[var(--st-band)] md:min-h-[82vh]">
          <ThemedImage
            src={store.heroImageUrl}
            alt={store.name}
            className="absolute inset-0"
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
            imgClassName="st-cinematic"
          />
        </div>
      </section>
    );
  }
  return (
    <section className="relative flex min-h-[90vh] items-center justify-center overflow-hidden bg-[var(--st-band)]" data-testid="hero" data-hero-style="fullscreen">
      <ThemedImage
        src={store.heroImageUrl}
        alt={store.name}
        className="absolute inset-0"
        sizes="100vw"
        priority
        imgClassName="st-cinematic"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#14120f]/55 via-[#14120f]/15 to-[#14120f]/10" aria-hidden />
      <Reveal className="relative z-10 max-w-3xl px-6 pb-6 pt-24 text-center text-[#fbf8f2]">
        <p className="mb-7 text-[10px] tracking-[0.44em] uppercase opacity-85">
          {t(locale, 'أزياء وإكسسوارات', 'Fashion & accessories')}
        </p>
        <h1 className="font-[family-name:var(--st-font-display)] text-5xl leading-[1.06] tracking-tight text-balance md:text-7xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mx-auto mt-7 max-w-lg text-[15px] leading-8 opacity-90">{subtitle}</p>
        ) : null}
        <Link
          href={`${base}/products`}
          className="mt-11 inline-flex h-12 items-center gap-2 border border-[#fbf8f2]/70 px-9 text-[10.5px] tracking-[0.32em] uppercase transition-colors hover:bg-[#fbf8f2] hover:text-[#1c1a18]"
        >
          {t(locale, 'تسوق المجموعة', 'Shop the collection')}
          <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.4} />
        </Link>
      </Reveal>
    </section>
  );
}

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20 md:px-10">
      <p className="mb-12 text-center text-[10px] tracking-[0.4em] uppercase text-[var(--st-muted)]">
        {t(locale, 'تصفح حسب القسم', 'Browse by category')}
      </p>
      <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 md:grid-cols-3">
        {categories.map((c, i) => (
          <Reveal key={c.id} delay={i * 90}>
            <Link href={`${base}/c/${c.slug}`} className="group block">
              <span className="block overflow-hidden bg-[var(--st-band)]">
                <ThemedImage
                  src={c.imageUrl ?? null}
                  alt={locale === 'ar' ? c.nameAr : c.nameEn}
                  className="aspect-[3/4] w-full"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  imgClassName="transition-transform duration-[1600ms] ease-out group-hover:scale-[1.04]"
                />
              </span>
              <span className="mt-5 block text-center">
                <span className="block font-[family-name:var(--st-font-display)] text-2xl tracking-tight">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </span>
                <span className="st-underline mt-2 inline-block text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">
                  {t(locale, 'اكتشف', 'Explore')}
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const { current } = effectivePrice(product);
  const opts = boutiqueOptions(store);
  return (
    <article
      className="group relative"
      data-testid="product-card"
      data-card-hover={opts.cardHover}
      data-show-quick-add={String(opts.showQuickAdd)}
    >
      <Link href={bestProductHref(base, product)} className="block overflow-hidden bg-[var(--st-band)]">
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          hoverSrc={opts.cardHover === 'second-image' ? (product.images[1] ?? null) : null}
          className="aspect-[3/4] w-full"
          sizes="(max-width: 768px) 50vw, 33vw"
          imgClassName={opts.cardHover === 'zoom' ? 'transition-transform duration-[1600ms] ease-out group-hover:scale-[1.05]' : undefined}
        />
      </Link>
      {/* FIX: showQuickAdd option - quiet add-to-cart over the image on hover / always on touch */}
      {opts.showQuickAdd && product.stock > 0 ? (
        <div className="pointer-events-none absolute inset-x-0 top-[62%] flex justify-center px-4" data-testid="quick-add">
          <AddToCartButton
            slug={store.slug}
            productId={product.id}
            label={t(locale, 'أضف إلى السلة', 'Add to cart')}
            className="pointer-events-auto h-10 translate-y-2 rounded-full bg-[var(--st-primary)] px-6 text-[10.5px] tracking-[0.22em] uppercase text-[var(--st-primary-fg)] opacity-0 shadow-[var(--st-shadow)] transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 max-md:translate-y-0 max-md:opacity-100"
          />
        </div>
      ) : null}
      <div className="pt-5 text-center">
        <Link
          href={bestProductHref(base, product)}
          className="font-[family-name:var(--st-font-display)] text-xl leading-snug tracking-tight transition-colors hover:text-[var(--st-accent)]"
        >
          {pName(product, locale)}
        </Link>
        <p className="mt-1.5 text-[12px] tabular-nums tracking-wide text-[var(--st-muted)]">
          {money(current, store.currency, locale)}
        </p>
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-6 py-20 md:px-10">
      <div className="mb-14 text-center">
        <p className="mb-4 text-[10px] tracking-[0.4em] uppercase text-[var(--st-muted)]">
          {t(locale, 'مختارات الدار', 'The house edit')}
        </p>
        <h2 className="font-[family-name:var(--st-font-display)] text-3xl tracking-tight md:text-5xl">{title}</h2>
      </div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-14 md:grid-cols-3 md:gap-x-8">
        {products.slice(0, 6).map((p, i) => (
          <Reveal key={p.id} delay={(i % 3) * 90}>
            <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
          </Reveal>
        ))}
      </div>
      {viewAllHref ? (
        <div className="mt-16 text-center">
          <Link href={viewAllHref} className="st-underline text-[10.5px] tracking-[0.32em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)]">
            {t(locale, 'عرض كل القطع', 'View all pieces')}
          </Link>
        </div>
      ) : null}
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const opts = boutiqueOptions(store);
  const showcase = featured.length > 0 ? featured : latest;
  const fresh = latest.length > 0 ? latest : featured;
  const chapters = categories.slice(0, 2);
  return (
    <div
      className="pb-24"
      data-testid="boutique-home"
      data-hero-style={opts.heroStyle}
      data-card-hover={opts.cardHover}
      data-show-quick-add={String(opts.showQuickAdd)}
    >
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}

      {sections.includes('featured') && showcase.length > 0 ? (
        <section className="mx-auto max-w-7xl px-6 py-24 md:px-10">
          <div className="mb-14 text-center">
            <p className="mb-4 text-[10px] tracking-[0.4em] uppercase text-[var(--st-muted)]">
              {t(locale, 'المجموعة الجديدة', 'The new collection')}
            </p>
            <h2 className="font-[family-name:var(--st-font-display)] text-4xl tracking-tight md:text-5xl">
              {t(locale, 'مختارات هذا الموسم', 'This season’s edit')}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-14 md:grid-cols-3 md:gap-x-8">
            {showcase.slice(0, 6).map((p, i) => (
              <Reveal key={p.id} delay={(i % 3) * 90}>
                <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
              </Reveal>
            ))}
          </div>
          <div className="mt-16 text-center">
            <Link href={viewAllHref} className="st-underline text-[10.5px] tracking-[0.32em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)]">
              {t(locale, 'اكتشف كل القطع', 'Explore all pieces')}
            </Link>
          </div>
        </section>
      ) : null}

      {sections.includes('categories') ? (
        <div className="mx-auto max-w-7xl space-y-20 px-6 py-10 md:px-10">
          {chapters.map((c, i) => (
            <section key={c.id} className="grid items-center gap-10 md:grid-cols-[1.15fr_0.85fr] md:gap-16">
              <Reveal className={cx('overflow-hidden bg-[var(--st-band)]', i % 2 === 1 && 'md:order-2')}>
                <ThemedImage
                  src={c.imageUrl ?? store.heroImageUrl}
                  alt={locale === 'ar' ? c.nameAr : c.nameEn}
                  className="aspect-[4/3] w-full"
                  sizes="(max-width: 768px) 100vw, 55vw"
                />
              </Reveal>
              <Reveal delay={120} className={cx('max-w-md', i % 2 === 1 && 'md:order-1 md:justify-self-end')}>
                <p className="mb-5 text-[10px] tracking-[0.4em] uppercase text-[var(--st-muted)]">
                  {t(locale, i === 0 ? 'قصتنا' : 'صناعتنا', i === 0 ? 'Our story' : 'Our craft')}
                </p>
                <h2 className="font-[family-name:var(--st-font-display)] text-4xl leading-tight tracking-tight md:text-5xl">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </h2>
                <p className="mt-6 text-[15px] leading-8 text-[var(--st-muted)]">
                  {i === 0
                    ? t(locale, 'قطع مختارة ببطء: قماش، جلد، ومعدن — تفاصيل هادئة تُصنع لتبقى.', 'Pieces chosen slowly: cloth, leather and metal — quiet details made to last.')
                    : t(locale, 'تُغلَّف كل قطعة بيدين، وتصل إليك في علبة هدايا أنيقة.', 'Every piece is wrapped by hand and arrives in an elegant gift box.')}
                </p>
                <Link href={`${base}/c/${c.slug}`} className="st-underline mt-9 inline-flex items-center gap-2 text-[10.5px] tracking-[0.3em] uppercase">
                  {t(locale, 'تصفح القسم', 'Browse the category')}
                  <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.4} />
                </Link>
              </Reveal>
            </section>
          ))}
        </div>
      ) : null}

      {sections.includes('newArrivals') && fresh.length > 0 ? (
        <section className="mx-auto max-w-7xl px-6 py-24 md:px-10">
          <div className="mb-14 text-center">
            <p className="mb-4 text-[10px] tracking-[0.4em] uppercase text-[var(--st-muted)]">
              {t(locale, 'وصل حديثًا', 'Just arrived')}
            </p>
            <h2 className="font-[family-name:var(--st-font-display)] text-4xl tracking-tight md:text-5xl">
              {t(locale, 'أحدث القطع', 'The latest pieces')}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-14 md:grid-cols-4 md:gap-x-6">
            {fresh.slice(0, 4).map((p, i) => (
              <Reveal key={p.id} delay={i * 80}>
                <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
