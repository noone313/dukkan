// FIX: gallery modular architecture - extracted home sections (Hero, CategoryStrip, ProductCard, ProductGridSection, Home)
'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type {
  StoreView,
  ThemeBaseProps,
  ThemeGridSectionProps,
  ThemeHomeProps,
  ThemeProductCardProps,
} from '../types';
import {
  Reveal,
  ThemedImage,
  bestProductHref,
  cx,
  effectivePrice,
  money,
  pName,
} from '../shared';
import { ThemeButton } from '../../primitives';
import { galleryAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

const RATIO_CLASS: Record<string, string> = {
  '4:5': 'aspect-[4/5]',
  '1:1': 'aspect-square',
  '3:4': 'aspect-[3/4]',
};

// FIX: read gallery themeOptions (gridMode, imageRatio, priceVisibility) with safe defaults
export function galleryOptions(store: StoreView) {
  const parsed = galleryAppearanceSchema.safeParse(store.themeOptions?.gallery ?? {});
  return parsed.success ? parsed.data : galleryAppearanceSchema.parse({});
}

export function Hero({ store, locale, base }: ThemeBaseProps) {
  return (
    <section className="relative flex min-h-[86vh] items-end overflow-hidden bg-[var(--st-band)]" data-testid="hero">
      <ThemedImage
        src={store.heroImageUrl}
        alt={store.name}
        className="absolute inset-0"
        sizes="100vw"
        priority
        imgClassName="st-cinematic"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1d1c19]/72 via-[#1d1c19]/18 to-transparent" aria-hidden />
      <div className="relative z-10 w-full px-6 pb-16 md:px-12 md:pb-20 lg:ps-28">
        <Reveal className="max-w-2xl text-[#f6f2ea]">
          <p className="mb-5 text-[11px] tracking-[0.36em] uppercase opacity-80">
            {t(locale, 'مجموعة مختارة', 'The selected collection')}
          </p>
          <h1 className="font-[family-name:var(--st-font-display)] text-5xl leading-[1.05] text-balance md:text-7xl">
            {locale === 'ar' ? store.heroTitleAr : store.heroTitleEn}
          </h1>
          {store.heroSubtitleAr || store.heroSubtitleEn ? (
            <p className="mt-6 max-w-md text-[15px] leading-8 opacity-85">
              {locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn}
            </p>
          ) : null}
          <Link
            href={`${base}/products`}
            className="st-underline mt-9 inline-flex items-center gap-2 text-[12px] tracking-[0.22em] uppercase"
          >
            {t(locale, 'اكتشف المجموعة', 'Explore the collection')}
            <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.4} />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  return (
    <section className="px-6 py-16 md:px-12">
      <div className="flex flex-wrap gap-x-8 gap-y-3 border-y border-[var(--st-border)] py-6">
        {categories.map((c) => (
          <Link key={c.id} href={`${base}/c/${c.slug}`} className="st-underline text-[12px] tracking-[0.24em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)]">
            {locale === 'ar' ? c.nameAr : c.nameEn}
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const { current } = effectivePrice(product);
  const opts = galleryOptions(store);
  const ratio = RATIO_CLASS[opts.imageRatio] ?? RATIO_CLASS['4:5']!;
  return (
    <article
      className="group"
      data-testid="product-card"
      data-image-ratio={opts.imageRatio}
      data-price-visibility={opts.priceVisibility}
    >
      <Link href={bestProductHref(base, product)} className="block overflow-hidden bg-[var(--st-band)]">
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          hoverSrc={product.images[1] ?? null}
          className={`${ratio} w-full`}
          sizes="(max-width: 768px) 100vw, 33vw"
          imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
        />
      </Link>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-4">
        <Link href={bestProductHref(base, product)} className="text-[13px] tracking-[0.14em] uppercase hover:text-[var(--st-accent)]">
          {pName(product, locale)}
        </Link>
        {/* FIX: priceVisibility option - always visible (default) or only on hover */}
        <span
          className={cx(
            'shrink-0 text-[13px] tabular-nums text-[var(--st-muted)]',
            opts.priceVisibility === 'hover' && 'opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100',
          )}
        >
          {money(current, store.currency, locale)}
        </span>
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  if (!products.length) return null;
  const opts = galleryOptions(store);
  const masonry = opts.gridMode === 'masonry';
  return (
    <section className="px-6 py-20 md:px-12" data-grid-mode={opts.gridMode}>
      <div className="mb-10 flex items-end justify-between gap-6">
        <h2 className="font-[family-name:var(--st-font-display)] text-3xl md:text-4xl">{title}</h2>
        {viewAllHref ? (
          <Link href={viewAllHref} className="st-underline text-[11px] tracking-[0.24em] uppercase text-[var(--st-muted)]">
            {t(locale, 'عرض الكل', 'View all')}
          </Link>
        ) : null}
      </div>
      {/* FIX: gridMode option - uniform grid (default) or masonry columns */}
      <div className={masonry ? 'columns-2 gap-5 md:columns-3' : 'grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3'}>
        {products.slice(0, 6).map((p, i) => (
          <Reveal key={p.id} delay={(i % 3) * 80} className={masonry ? 'mb-12 break-inside-avoid' : undefined}>
            <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const showcase = featured.length > 0 ? featured : latest;
  const lookbook = latest.length > 0 ? latest : featured;
  const opts = galleryOptions(store);
  const ratio = RATIO_CLASS[opts.imageRatio] ?? RATIO_CLASS['4:5']!;
  const scrollRail = (direction: 1 | -1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.72 * (locale === 'ar' ? -1 : 1), behavior: 'smooth' });
  };
  return (
    <div className="pb-24">
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}

      {sections.includes('featured') && showcase.length > 0 ? (
        <section className="pt-24">
          <div className="mb-10 flex items-end justify-between gap-6 px-6 md:px-12">
            <div>
              <p className="mb-3 text-[10px] tracking-[0.34em] uppercase text-[var(--st-muted)]">
                {t(locale, 'مختارات هذا الموسم', 'Selected this season')}
              </p>
              <h2 className="font-[family-name:var(--st-font-display)] text-4xl md:text-5xl">
                {t(locale, 'قطع مميزة', 'Featured pieces')}
              </h2>
            </div>
            <div className="flex gap-2">
              <ThemeButton bare type="button" onClick={() => scrollRail(-1)} className="grid size-11 place-items-center rounded-full border border-[var(--st-border)] transition-colors hover:border-[var(--st-fg)]" aria-label={t(locale, 'السابق', 'Previous')}>
                <ArrowLeft className="size-4 rtl:rotate-180" strokeWidth={1.4} />
              </ThemeButton>
              <ThemeButton bare type="button" onClick={() => scrollRail(1)} className="grid size-11 place-items-center rounded-full border border-[var(--st-border)] transition-colors hover:border-[var(--st-fg)]" aria-label={t(locale, 'التالي', 'Next')}>
                <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.4} />
              </ThemeButton>
            </div>
          </div>
          <div ref={railRef} className="st-no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-6 px-6 pb-4 md:scroll-px-12 md:px-12">
            {showcase.slice(0, 8).map((p) => (
              <Link
                key={p.id}
                href={bestProductHref(base, p)}
                className="group w-[72vw] shrink-0 snap-start sm:w-[44vw] lg:w-[27vw]"
                data-image-ratio={opts.imageRatio}
              >
                <div className="overflow-hidden bg-[var(--st-band)]">
                  <ThemedImage
                    src={p.images[0]}
                    alt={pName(p, locale)}
                    className={`${ratio} w-full`}
                    sizes="(max-width: 640px) 72vw, (max-width: 1024px) 44vw, 27vw"
                    imgClassName="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-4">
                  <span className="text-[12px] tracking-[0.16em] uppercase">{pName(p, locale)}</span>
                  <span
                    className={cx(
                      'text-[12px] tabular-nums text-[var(--st-muted)]',
                      opts.priceVisibility === 'hover' && 'opacity-0 transition-opacity group-hover:opacity-100',
                    )}
                  >
                    {money(effectivePrice(p).current, store.currency, locale)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {sections.includes('categories') && categories.length > 0 ? (
        <div className="mt-28">
          {categories.slice(0, 2).map((c, i) => (
            <section key={c.id} className="grid items-center gap-8 px-6 py-14 md:grid-cols-2 md:gap-16 md:px-12">
              <Reveal className={cx('relative overflow-hidden bg-[var(--st-band)]', i % 2 === 1 && 'md:order-2')}>
                <ThemedImage
                  src={c.imageUrl ?? (i === 0 ? store.heroImageUrl : lookbook[0]?.images[0] ?? null)}
                  alt={locale === 'ar' ? c.nameAr : c.nameEn}
                  className="aspect-[4/3] w-full"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </Reveal>
              <Reveal delay={120} className={cx('max-w-md', i % 2 === 1 ? 'md:order-1 md:justify-self-end' : '')}>
                <p className="mb-4 text-[10px] tracking-[0.34em] uppercase text-[var(--st-muted)]">
                  {t(locale, `الفصل ${i + 1}`, `Chapter ${i + 1}`)}
                </p>
                <h2 className="font-[family-name:var(--st-font-display)] text-4xl leading-tight md:text-5xl">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </h2>
                <p className="mt-5 text-[15px] leading-8 text-[var(--st-muted)]">
                  {i % 2 === 0
                    ? t(locale, 'قطع مصنوعة لتعيش طويلًا، تختارها العين قبل اليد. تفاصيل هادئة ومواد أصيلة في كل قطعة.', 'Pieces made to outlive trends — chosen by the eye before the hand. Quiet details, honest materials.')
                    : t(locale, 'مجموعة صغيرة تُصنع بكميات محدودة، تصلح للهدايا وللبيت معًا. تُشحن بعناية من الاستوديو.', 'A small collection released in limited runs — equally at home as a gift or in your own rooms. Shipped with care.')}
                </p>
                <Link href={`${base}/c/${c.slug}`} className="st-underline mt-8 inline-flex items-center gap-2 text-[11px] tracking-[0.26em] uppercase">
                  {t(locale, 'تصفح القسم', 'Browse the section')}
                  <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.4} />
                </Link>
              </Reveal>
            </section>
          ))}
        </div>
      ) : null}

      {sections.includes('newArrivals') && lookbook.length > 0 ? (
        <section className="px-6 pt-28 md:px-12">
          <div className="mb-10 flex items-end justify-between gap-6">
            <div>
              <p className="mb-3 text-[10px] tracking-[0.34em] uppercase text-[var(--st-muted)]">
                {t(locale, 'دفتر الصور', 'Lookbook')}
              </p>
              <h2 className="font-[family-name:var(--st-font-display)] text-4xl md:text-5xl">
                {t(locale, 'وصل حديثًا', 'New arrivals')}
              </h2>
            </div>
            <Link href={viewAllHref} className="st-underline text-[11px] tracking-[0.24em] uppercase text-[var(--st-muted)]">
              {t(locale, 'كل القطع', 'All pieces')}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
            {lookbook.slice(0, 5).map((p, i) => {
              const feature = i === 0;
              return (
                <Reveal key={p.id} className={cx(feature ? 'col-span-2 md:row-span-2' : '')}>
                  <Link href={bestProductHref(base, p)} className="group relative block overflow-hidden bg-[var(--st-band)]">
                    <ThemedImage
                      src={p.images[0]}
                      alt={pName(p, locale)}
                      className={cx('w-full', feature ? 'aspect-[4/5] md:aspect-[3/4]' : 'aspect-square')}
                      sizes={feature ? '(max-width: 768px) 100vw, 50vw' : '(max-width: 768px) 50vw, 25vw'}
                      imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent p-4 text-[11px] tracking-[0.2em] uppercase text-white">
                      {pName(p, locale)}
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
