'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ZoomIn,
} from 'lucide-react';
import type { ThemeDefinition } from '../types';
import {
  CartTrigger,
  DeliveryInfo,
  LanguageSwitch,
  PurchasePanel,
  Reveal,
  SearchBox,
  ThemedImage,
  bestProductHref,
  cx,
  discountPct,
  effectivePrice,
  money,
  pName,
  trackRecentlyViewed,
} from '../shared';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

const gallery: ThemeDefinition = {
  id: 'gallery',
  name: 'Gallery',
  tagline: {
    ar: 'معرض بصري هادئ للتصوير والتصميم',
    en: 'A quiet, visual-first gallery for design-led brands',
  },
  tokens: {
    bg: '#f4f1ec',
    card: '#faf8f4',
    fg: '#2b2a27',
    muted: '#6f6a62',
    border: '#ddd6cc',
    primary: '#3a3936',
    primaryFg: '#faf8f4',
    accent: '#96593f',
    accentFg: '#fbf7f2',
    radius: '2px',
    shadow: '0 24px 60px -42px rgba(43, 42, 39, 0.5)',
    band: '#ece7df',
  },
  fonts: {
    displayAr: 'var(--font-noto-naskh)',
    displayEn: 'var(--font-cormorant)',
    ar: ['notoNaskh', 'amiri', 'readex', 'alexandria'],
    en: ['inter', 'manrope', 'dmSans'],
  },
  palette: {
    primary: ['#3a3936', '#2b2a27', '#4a4741', '#565049'],
    accent: ['#96593f', '#975c41', '#7c4a35', '#5f574c'],
  },

  AnnouncementBar() {
    return null;
  },

  Header({ store, locale, base, categories }) {
    const [menu, setMenu] = useState(false);
    const [search, setSearch] = useState(false);
    return (
      <>
        <aside className="st-rail fixed inset-y-0 start-0 z-40 hidden w-[84px] flex-col items-center justify-between border-e border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-card)_94%,transparent)] py-7 backdrop-blur-md lg:flex">
          <div className="flex flex-col items-center gap-8">
            <Link href={base} aria-label={store.name} className="group flex flex-col items-center gap-2">
              {store.logoUrl ? (
                <ThemedImage src={store.logoUrl} alt={store.name} className="size-9" sizes="36px" imgClassName="object-contain" />
              ) : (
                <span className="font-[family-name:var(--st-font-display)] text-2xl leading-none tracking-tight">
                  {store.name.slice(0, 1)}
                </span>
              )}
              <span className="h-px w-5 bg-[var(--st-border)] transition-all group-hover:w-8" />
            </Link>
            <span className="select-none text-[9px] tracking-[0.34em] uppercase text-[var(--st-muted)] [writing-mode:vertical-rl]">
              {store.name}
            </span>
          </div>
          <nav className="flex flex-col items-center gap-7 text-[var(--st-fg)]">
            <button type="button" onClick={() => setMenu(true)} aria-label={t(locale, 'القائمة', 'Menu')} className="transition-colors hover:text-[var(--st-accent)]">
              <Menu className="size-[19px]" strokeWidth={1.4} />
            </button>
            <button type="button" onClick={() => setSearch(true)} aria-label={t(locale, 'بحث', 'Search')} className="transition-colors hover:text-[var(--st-accent)]">
              <Search className="size-[19px]" strokeWidth={1.4} />
            </button>
            <CartTrigger slug={store.slug} iconClassName="block size-[19px]" className="text-[var(--st-fg)] hover:text-[var(--st-accent)]" />
            <Link href={`${base}/account`} aria-label={t(locale, 'حسابي', 'Account')} className="transition-colors hover:text-[var(--st-accent)]">
              <User className="size-[19px]" strokeWidth={1.4} />
            </Link>
          </nav>
          <LanguageSwitch locale={locale} className="text-[10px] tracking-[0.2em] uppercase text-[var(--st-muted)] hover:text-[var(--st-accent)]" />
        </aside>

        {menu ? (
          <div className="fixed inset-0 z-50 grid bg-[color-mix(in_srgb,var(--st-bg)_97%,transparent)] backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setMenu(false)}
              className="absolute end-6 top-6 grid size-11 place-items-center rounded-full border border-[var(--st-border)] transition-colors hover:border-[var(--st-fg)]"
              aria-label={t(locale, 'إغلاق', 'Close')}
            >
              <X className="size-5" strokeWidth={1.4} />
            </button>
            <div className="mx-auto flex w-full max-w-4xl flex-col justify-center px-8 py-20 lg:ps-24">
              <p className="mb-10 text-[11px] tracking-[0.32em] uppercase text-[var(--st-muted)]">
                {t(locale, 'تصفح المتجر', 'Browse the house')}
              </p>
              <nav className="flex flex-col">
                <Link href={`${base}/products`} onClick={() => setMenu(false)} className="group flex items-baseline justify-between border-b border-[var(--st-border)] py-5 font-[family-name:var(--st-font-display)] text-4xl transition-colors hover:text-[var(--st-accent)] md:text-5xl">
                  {t(locale, 'كل القطع', 'All pieces')}
                  <ChevronRight className="size-5 opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" />
                </Link>
                {categories.map((c) => (
                  <Link key={c.id} href={`${base}/c/${c.slug}`} onClick={() => setMenu(false)} className="group flex items-baseline justify-between border-b border-[var(--st-border)] py-5 font-[family-name:var(--st-font-display)] text-4xl transition-colors hover:text-[var(--st-accent)] md:text-5xl">
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                    <ChevronRight className="size-5 opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" />
                  </Link>
                ))}
              </nav>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-[12px] text-[var(--st-muted)]">
                <Link href={`${base}/account`} onClick={() => setMenu(false)} className="hover:text-[var(--st-fg)]">{t(locale, 'حسابي', 'My account')}</Link>
                <LanguageSwitch locale={locale} className="hover:text-[var(--st-fg)]" />
                {store.contactPhone ? <span dir="ltr">{store.contactPhone}</span> : null}
              </div>
            </div>
          </div>
        ) : null}

        {search ? (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-[color-mix(in_srgb,var(--st-bg)_96%,transparent)] px-6 pt-32 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setSearch(false)}
              className="absolute end-6 top-6 grid size-11 place-items-center rounded-full border border-[var(--st-border)]"
              aria-label={t(locale, 'إغلاق', 'Close')}
            >
              <X className="size-5" strokeWidth={1.4} />
            </button>
            <div className="w-full max-w-xl">
              <p className="mb-6 text-[11px] tracking-[0.32em] uppercase text-[var(--st-muted)]">{t(locale, 'ابحث', 'Search')}</p>
              <SearchBox
                slug={store.slug}
                base={base}
                locale={locale}
                currency={store.currency}
                inputClassName="font-[family-name:var(--st-font-display)] text-2xl md:text-3xl"
                placeholder={t(locale, 'اسم القطعة أو المجموعة…', 'A piece, a collection…')}
              />
            </div>
          </div>
        ) : null}
      </>
    );
  },

  Hero({ store, locale, base }) {
    return (
      <section className="relative flex min-h-[86vh] items-end overflow-hidden bg-[var(--st-band)]">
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
  },

  CategoryStrip({ locale, base, categories }) {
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
  },

  ProductCard({ store, locale, base, product }) {
    const { current } = effectivePrice(product);
    return (
      <article className="group">
        <Link href={bestProductHref(base, product)} className="block overflow-hidden bg-[var(--st-band)]">
          <ThemedImage
            src={product.images[0]}
            alt={pName(product, locale)}
            hoverSrc={product.images[1] ?? null}
            className="aspect-[4/5] w-full"
            sizes="(max-width: 768px) 100vw, 33vw"
            imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
          />
        </Link>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-4">
          <Link href={bestProductHref(base, product)} className="text-[13px] tracking-[0.14em] uppercase hover:text-[var(--st-accent)]">
            {pName(product, locale)}
          </Link>
          <span className="shrink-0 text-[13px] tabular-nums text-[var(--st-muted)]">
            {money(current, store.currency, locale)}
          </span>
        </div>
      </article>
    );
  },

  ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="px-6 py-20 md:px-12">
        <div className="mb-10 flex items-end justify-between gap-6">
          <h2 className="font-[family-name:var(--st-font-display)] text-3xl md:text-4xl">{title}</h2>
          {viewAllHref ? (
            <Link href={viewAllHref} className="st-underline text-[11px] tracking-[0.24em] uppercase text-[var(--st-muted)]">
              {t(locale, 'عرض الكل', 'View all')}
            </Link>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3">
          {products.slice(0, 6).map((p, i) => (
            <Reveal key={p.id} delay={(i % 3) * 80}>
              <gallery.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
            </Reveal>
          ))}
        </div>
      </section>
    );
  },

  Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }) {
    const railRef = useRef<HTMLDivElement>(null);
    const showcase = featured.length > 0 ? featured : latest;
    const lookbook = latest.length > 0 ? latest : featured;
    const scrollRail = (direction: 1 | -1) => {
      const el = railRef.current;
      if (!el) return;
      el.scrollBy({ left: direction * el.clientWidth * 0.72 * (locale === 'ar' ? -1 : 1), behavior: 'smooth' });
    };
    return (
      <div className="pb-24">
        {sections.includes('hero') ? <gallery.Hero store={store} locale={locale} base={base} categories={categories} /> : null}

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
                <button type="button" onClick={() => scrollRail(-1)} className="grid size-11 place-items-center rounded-full border border-[var(--st-border)] transition-colors hover:border-[var(--st-fg)]" aria-label={t(locale, 'السابق', 'Previous')}>
                  <ArrowLeft className="size-4 rtl:rotate-180" strokeWidth={1.4} />
                </button>
                <button type="button" onClick={() => scrollRail(1)} className="grid size-11 place-items-center rounded-full border border-[var(--st-border)] transition-colors hover:border-[var(--st-fg)]" aria-label={t(locale, 'التالي', 'Next')}>
                  <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.4} />
                </button>
              </div>
            </div>
            <div ref={railRef} className="st-no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-6 px-6 pb-4 md:scroll-px-12 md:px-12">
              {showcase.slice(0, 8).map((p) => (
                <Link
                  key={p.id}
                  href={bestProductHref(base, p)}
                  className="group w-[72vw] shrink-0 snap-start sm:w-[44vw] lg:w-[27vw]"
                >
                  <div className="overflow-hidden bg-[var(--st-band)]">
                    <ThemedImage
                      src={p.images[0]}
                      alt={pName(p, locale)}
                      className="aspect-[4/5] w-full"
                      sizes="(max-width: 640px) 72vw, (max-width: 1024px) 44vw, 27vw"
                      imgClassName="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-4">
                    <span className="text-[12px] tracking-[0.16em] uppercase">{pName(p, locale)}</span>
                    <span className="text-[12px] tabular-nums text-[var(--st-muted)]">{money(effectivePrice(p).current, store.currency, locale)}</span>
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
  },

  Listing({ store, locale, base, categories, products, meta, facets, path, query, title, subtitle }) {
    const [filters, setFilters] = useState(false);
    const activeCategory = query.category ? categories.find((c) => c.slug === query.category) : null;
    const sortOptions = [
      { value: 'newest', label: t(locale, 'الأحدث', 'Newest') },
      { value: 'price_asc', label: t(locale, 'الأقل سعرًا', 'Price · low to high') },
      { value: 'price_desc', label: t(locale, 'الأعلى سعرًا', 'Price · high to low') },
    ];
    const href = (next: { sort?: string; category?: string | null; page?: number }) => {
      const p = new URLSearchParams();
      const sort = next.sort ?? query.sort;
      const category = next.category === undefined ? query.category : next.category;
      const page = next.page ?? 1;
      if (query.q) p.set('q', query.q);
      if (sort) p.set('sort', sort);
      if (category) p.set('category', category);
      if (page > 1) p.set('page', String(page));
      const qs = p.toString();
      return qs ? `${path}?${qs}` : path;
    };
    const countFor = (id: string | null) =>
      id === null ? meta.total : (facets?.find((f) => f.categoryId === id)?.count ?? 0);
    return (
      <div className="px-6 pb-20 pt-16 md:px-12">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--st-border)] pb-8">
          <div className="max-w-xl">
            <p className="mb-3 text-[10px] tracking-[0.34em] uppercase text-[var(--st-muted)]">
              {t(locale, `${meta.total} قطعة`, `${meta.total} pieces`)}
            </p>
            <h1 className="font-[family-name:var(--st-font-display)] text-4xl leading-tight md:text-5xl">{title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFilters(true)}
              className="inline-flex h-11 items-center gap-2 border border-[var(--st-border)] px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-[var(--st-fg)]"
            >
              {t(locale, 'تصفية', 'Filter')}
            </button>
            <div className="flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[var(--st-muted)]">
              {sortOptions.map((s) => (
                <Link
                  key={s.value}
                  href={href({ sort: s.value })}
                  className={cx('px-1 py-2 transition-colors hover:text-[var(--st-fg)]', (query.sort ?? 'newest') === s.value && 'text-[var(--st-fg)] underline underline-offset-4')}
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {activeCategory ? (
          <div className="flex items-center gap-3 py-5 text-[11px] tracking-[0.18em] uppercase">
            <span>{locale === 'ar' ? activeCategory.nameAr : activeCategory.nameEn}</span>
            <Link href={href({ category: null })} className="text-[var(--st-accent)] hover:underline">
              {t(locale, 'إزالة', 'Clear')} ×
            </Link>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-x-5 gap-y-12 pt-10 md:grid-cols-3">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 3) * 60}>
              <gallery.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
            </Reveal>
          ))}
        </div>

        {products.length === 0 ? (
          <p className="py-24 text-center text-[15px] text-[var(--st-muted)]">
            {t(locale, 'لا توجد قطع مطابقة.', 'No pieces match this view.')}
          </p>
        ) : null}

        {meta.totalPages > 1 ? (
          <div className="mt-16 flex items-center justify-center gap-8 text-[11px] tracking-[0.22em] uppercase">
            {meta.hasPrev ? (
              <Link href={href({ page: meta.page - 1 })} className="st-underline">{t(locale, 'السابق', 'Previous')}</Link>
            ) : (
              <span className="opacity-30">{t(locale, 'السابق', 'Previous')}</span>
            )}
            <span className="text-[var(--st-muted)]">{meta.page} / {meta.totalPages}</span>
            {meta.hasNext ? (
              <Link href={href({ page: meta.page + 1 })} className="st-underline">{t(locale, 'التالي', 'Next')}</Link>
            ) : (
              <span className="opacity-30">{t(locale, 'التالي', 'Next')}</span>
            )}
          </div>
        ) : null}

        <div
          className={cx(
            'fixed inset-y-0 end-0 z-50 w-full max-w-sm border-s border-[var(--st-border)] bg-[var(--st-card)] p-8 shadow-[var(--st-shadow)] transition-transform duration-500 ease-out',
            filters ? 'translate-x-0' : 'translate-x-full rtl:-translate-x-full',
          )}
          aria-hidden={!filters}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--st-font-display)] text-2xl">{t(locale, 'التصفية', 'Filter')}</h2>
            <button type="button" onClick={() => setFilters(false)} className="grid size-10 place-items-center rounded-full border border-[var(--st-border)]" aria-label={t(locale, 'إغلاق', 'Close')}>
              <X className="size-4" strokeWidth={1.4} />
            </button>
          </div>
          <div className="mt-8">
            <p className="mb-4 text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'الأقسام', 'Collections')}</p>
            <nav className="flex flex-col divide-y divide-[var(--st-border)]">
              <Link href={href({ category: null })} onClick={() => setFilters(false)} className={cx('flex items-center justify-between py-3 text-sm', !query.category && 'text-[var(--st-accent)]')}>
                {t(locale, 'كل القطع', 'All pieces')}
                <span className="text-[11px] text-[var(--st-muted)]">{countFor(null)}</span>
              </Link>
              {categories.map((c) => (
                <Link key={c.id} href={href({ category: c.slug })} onClick={() => setFilters(false)} className={cx('flex items-center justify-between py-3 text-sm', query.category === c.slug && 'text-[var(--st-accent)]')}>
                  <span>{locale === 'ar' ? c.nameAr : c.nameEn}</span>
                  <span className="text-[11px] text-[var(--st-muted)]">{countFor(c.id)}</span>
                </Link>
              ))}
            </nav>
          </div>
          <div className="mt-10">
            <p className="mb-4 text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'الترتيب', 'Sort')}</p>
            <nav className="flex flex-col gap-3 text-sm">
              {sortOptions.map((s) => (
                <Link key={s.value} href={href({ sort: s.value })} onClick={() => setFilters(false)} className={cx((query.sort ?? 'newest') === s.value && 'text-[var(--st-accent)]')}>
                  {s.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        {filters ? (
          <button type="button" aria-label={t(locale, 'إغلاق', 'Close')} onClick={() => setFilters(false)} className="fixed inset-0 z-40 bg-black/25" />
        ) : null}
      </div>
    );
  },

  ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }) {
    const [zoom, setZoom] = useState<number | null>(null);
    const [details, setDetails] = useState(true);
    useEffect(() => {
      trackRecentlyViewed(store.slug, {
        slug: product.slug,
        nameAr: product.nameAr,
        nameEn: product.nameEn,
        price: product.price,
        salePrice: product.salePrice,
        image: product.images[0] ?? null,
      });
    }, [store.slug, product]);
    const name = pName(product, locale);
    const description = locale === 'ar' ? product.descriptionAr : product.descriptionEn;
    const images = product.images.length > 0 ? product.images : [''];
    return (
      <div className="px-6 pb-24 pt-10 md:px-12">
        <nav className="flex flex-wrap items-center gap-2 py-4 text-[10px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
          <Link href={base} className="hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
          <span className="opacity-40">/</span>
          {categoryName && categorySlug ? (
            <>
              <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-fg)]">{categoryName}</Link>
              <span className="opacity-40">/</span>
            </>
          ) : null}
          <span className="text-[var(--st-fg)]">{name}</span>
        </nav>

        <div className="grid gap-12 md:grid-cols-[1.15fr_0.85fr] md:gap-16">
          <div className="space-y-4">
            {images.map((src, i) => (
              <button key={src + i} type="button" onClick={() => src && setZoom(i)} className="group relative block w-full overflow-hidden bg-[var(--st-band)]" aria-label={t(locale, 'تكبير الصورة', 'Zoom image')}>
                <ThemedImage
                  src={src}
                  alt={`${name} ${i + 1}`}
                  className="aspect-[4/5] w-full"
                  sizes="(max-width: 768px) 100vw, 55vw"
                  priority={i === 0}
                  imgClassName="transition-transform duration-[1500ms] ease-out group-hover:scale-[1.04]"
                />
                <span className="absolute end-4 top-4 grid size-9 place-items-center rounded-full bg-[var(--st-card)]/85 opacity-0 transition-opacity group-hover:opacity-100">
                  <ZoomIn className="size-4" strokeWidth={1.4} />
                </span>
              </button>
            ))}
          </div>

          <div className="md:sticky md:top-10 md:self-start">
            <p className="text-[10px] tracking-[0.32em] uppercase text-[var(--st-muted)]">
              {product.sku ? `REF. ${product.sku}` : t(locale, 'قطعة مختارة', 'Edition')}
            </p>
            <h1 className="mt-4 font-[family-name:var(--st-font-display)] text-4xl leading-tight md:text-5xl">{name}</h1>
            {discountPct(product) ? (
              <p className="mt-3 text-[11px] tracking-[0.2em] uppercase text-[var(--st-accent)]">
                {t(locale, 'تخفيض الموسم', 'Season edit')} · −{discountPct(product)}%
              </p>
            ) : null}
            <div className="my-8 h-px bg-[var(--st-border)]" />
            <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
            <DeliveryInfo locale={locale} className="mt-8" />
            <div className="my-10 h-px bg-[var(--st-border)]" />
            <button type="button" onClick={() => setDetails((v) => !v)} className="flex w-full items-center justify-between py-2 text-[11px] tracking-[0.24em] uppercase" aria-expanded={details}>
              {t(locale, 'التفاصيل', 'The details')}
              <span className="text-lg leading-none">{details ? '−' : '+'}</span>
            </button>
            {details ? (
              <p className="whitespace-pre-line pb-4 text-[14.5px] leading-8 text-[var(--st-muted)]">
                {description ?? t(locale, 'قطعة مصنوعة بعناية من مواد مختارة، تُرافقك لسنوات.', 'Made with care from considered materials, built to stay with you for years.')}
              </p>
            ) : null}
            <div className="mt-6 space-y-2 border-t border-[var(--st-border)] pt-4 text-[11px] tracking-[0.18em] uppercase text-[var(--st-muted)]">
              <p>{t(locale, 'شحن مؤمّن', 'Insured shipping')} · {t(locale, 'إرجاع خلال 14 يومًا', '14-day returns')}</p>
              {store.contactEmail ? <p dir="ltr" className="text-start">{store.contactEmail}</p> : null}
            </div>
          </div>
        </div>

        {related.length > 0 ? (
          <section className="mt-28">
            <p className="mb-8 text-[10px] tracking-[0.34em] uppercase text-[var(--st-muted)]">
              {t(locale, 'قد يعجبك أيضًا', 'You may also like')}
            </p>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
              {related.slice(0, 3).map((p) => (
                <gallery.ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
              ))}
            </div>
          </section>
        ) : null}

        {zoom !== null && images[zoom] ? (
          <div className="fixed inset-0 z-[60] grid place-items-center bg-[#171614]/92 p-6 backdrop-blur-sm" onClick={() => setZoom(null)}>
            <button type="button" onClick={() => setZoom(null)} className="absolute end-6 top-6 grid size-11 place-items-center rounded-full border border-white/30 text-white" aria-label={t(locale, 'إغلاق', 'Close')}>
              <X className="size-5" strokeWidth={1.4} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={images[zoom]} alt={name} className="max-h-[88vh] max-w-full object-contain" />
          </div>
        ) : null}
      </div>
    );
  },

  Footer({ store, locale, base, categories }) {
    return (
      <footer className="border-t border-[var(--st-border)] px-6 py-12 md:px-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-[family-name:var(--st-font-display)] text-3xl">{store.name}</p>
            <p className="mt-3 max-w-sm text-[13px] leading-6 text-[var(--st-muted)]">
              {t(locale, 'قطع مختارة بعين هادئة، تُشحن من الاستوديو إلى بابك.', 'Pieces chosen with a quiet eye, shipped from the studio to your door.')}
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-7 gap-y-3 text-[11px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
            {categories.slice(0, 4).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-fg)]">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
            <Link href={`${base}/products`} className="hover:text-[var(--st-fg)]">{t(locale, 'كل القطع', 'All pieces')}</Link>
          </nav>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-[var(--st-border)] pt-6 text-[10px] tracking-[0.22em] uppercase text-[var(--st-muted)] md:flex-row md:items-center md:justify-between">
          <span>© {new Date().getFullYear()} {store.name} — {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}</span>
          <div className="flex items-center gap-6">
            <LanguageSwitch locale={locale} className="hover:text-[var(--st-fg)]" />
            {store.contactPhone ? <span dir="ltr">{store.contactPhone}</span> : null}
          </div>
        </div>
      </footer>
    );
  },

  MobileNav({ store, locale, base }) {
    return (
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-card)_96%,transparent)] py-2 backdrop-blur-md lg:hidden">
        <Link href={base} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
          <span className="text-base leading-none">⌂</span>
          {t(locale, 'الرئيسية', 'Home')}
        </Link>
        <Link href={`${base}/products`} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
          <ShoppingBag className="size-[17px]" strokeWidth={1.4} />
          {t(locale, 'القطع', 'Shop')}
        </Link>
        <div className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
          <CartTrigger slug={store.slug} iconClassName="block size-[17px]" />
          {t(locale, 'السلة', 'Cart')}
        </div>
        <Link href={`${base}/products`} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
          <Search className="size-[17px]" strokeWidth={1.4} />
          {t(locale, 'بحث', 'Search')}
        </Link>
        <Link href={`${base}/account`} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
          <User className="size-[17px]" strokeWidth={1.4} />
          {t(locale, 'حسابي', 'Account')}
        </Link>
      </nav>
    );
  },
};

export default gallery;
