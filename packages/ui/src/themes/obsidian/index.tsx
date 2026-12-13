'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowRight, Menu, User } from 'lucide-react';
import type { ThemeDefinition } from '../types';
import {
  AddToCartButton,
  CartTrigger,
  DeliveryInfo,
  LanguageSwitch,
  PurchasePanel,
  QuickViewButton,
  RecentlyViewed,
  Reveal,
  SectionHeading,
  StickyHeader,
  ThemedImage,
  bestProductHref,
  effectivePrice,
  money,
  pName,
  trackRecentlyViewed,
} from '../shared';

const obsidian: ThemeDefinition = {
  id: 'obsidian',
  name: 'Obsidian',
  tagline: {
    ar: 'فخامة داكنة هادئة بلمسة شامبانيا',
    en: 'Quiet dark luxury with a champagne gesture',
  },
  tokens: {
    bg: '#171614',
    card: '#1e1c19',
    fg: '#ece6da',
    muted: '#a89f8f',
    border: '#34302a',
    primary: '#d8c7a8',
    primaryFg: '#171614',
    accent: '#7a684b',
    accentFg: '#f5efe3',
    radius: '0px',
    shadow: '0 32px 80px -40px rgba(0, 0, 0, 0.75)',
    band: '#1b1916',
  },
  fonts: {
    displayAr: 'var(--font-amiri)',
    displayEn: 'var(--font-playfair)',
    ar: ['amiri', 'notoNaskh', 'tajawal', 'plex'],
    en: ['playfair', 'inter', 'dmSans', 'cormorant'],
  },
  palette: {
    primary: ['#d8c7a8', '#c2b195', '#e5d8c2', '#9f8f73'],
    accent: ['#7a684b', '#7a6a50', '#a08c6b', '#5f5544'],
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="border-b border-[var(--st-border)] bg-[var(--st-bg)] px-4 py-2 text-center text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">
        {text}
      </div>
    );
  },

  Header({ store, locale, base, categories }) {
    return (
      <StickyHeader className="group border-b border-transparent bg-[color-mix(in_srgb,var(--st-bg)_78%,transparent)] backdrop-blur-md transition-all group-data-[scrolled=true]:border-[var(--st-border)] group-data-[scrolled=true]:bg-[color-mix(in_srgb,var(--st-bg)_94%,transparent)]">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-6 px-5 transition-all group-data-[scrolled=true]:h-14">
          <nav className="hidden items-center gap-7 text-[10.5px] tracking-[0.24em] uppercase md:flex">
            {categories.slice(0, 3).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="st-navlink text-[var(--st-muted)] hover:text-[var(--st-fg)]">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
            <Link href={`${base}/products`} className="st-navlink text-[var(--st-muted)] hover:text-[var(--st-fg)]">
              {locale === 'ar' ? 'المجموعة' : 'Collection'}
            </Link>
          </nav>
          <details className="md:hidden">
            <summary className="flex list-none items-center" aria-label="Menu">
              <Menu className="size-5" />
            </summary>
            <nav className="st-pop absolute inset-x-4 top-full z-50 flex flex-col gap-3 border border-[var(--st-border)] bg-[var(--st-card)] p-5 text-sm">
              {categories.map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`}>{locale === 'ar' ? c.nameAr : c.nameEn}</Link>
              ))}
              <LanguageSwitch locale={locale} className="text-[var(--st-muted)]" />
            </nav>
          </details>

          <Link href={base} className="absolute start-1/2 -translate-x-1/2 rtl:translate-x-1/2 text-center">
            <span className="font-[family-name:var(--st-font-display)] text-xl tracking-[0.3em] uppercase md:text-2xl">
              {store.name}
            </span>
            <span className="mt-0.5 block text-[8.5px] tracking-[0.4em] uppercase text-[var(--st-muted)]">
              {locale === 'ar' ? 'دار' : 'Maison'}
            </span>
          </Link>

          <div className="flex items-center gap-5">
            <Link href={`${base}/account`} aria-label="Account" className="hidden text-[var(--st-muted)] hover:text-[var(--st-fg)] sm:block">
              <User className="size-[18px] stroke-[1.2]" />
            </Link>
            <CartTrigger slug={store.slug} iconClassName="block size-[19px] text-[var(--st-fg)]" />
          </div>
        </div>
      </StickyHeader>
    );
  },

  Hero({ store, locale, base }) {
    const title = locale === 'ar' ? store.heroTitleAr : store.heroTitleEn;
    const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
    return (
      <section className="relative -mt-20 flex min-h-[88vh] items-end overflow-hidden">
        <div className="absolute inset-0">
          <ThemedImage
            src={store.heroImageUrl}
            alt={store.name}
            className="size-full"
            sizes="100vw"
            priority
            imgClassName="st-cinematic"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0c0a] via-[#0d0c0a]/35 to-[#0d0c0a]/20" aria-hidden />
        </div>
        <div className="relative mx-auto w-full max-w-6xl px-6 pb-20 md:pb-28">
          <Reveal>
            <p className="mb-6 flex items-center gap-3 text-[10px] tracking-[0.4em] uppercase text-[var(--st-primary)]">
              <span className="h-px w-10 bg-[var(--st-primary)]/70" />
              {locale === 'ar' ? 'مجموعة ٢٠٢٦' : 'Collection 2026'}
            </p>
            <h1 className="max-w-3xl font-[family-name:var(--st-font-display)] text-4xl leading-[1.12] text-balance md:text-6xl lg:text-7xl">
              {title}
            </h1>
            {subtitle ? <p className="mt-6 max-w-xl text-sm leading-8 text-[#d8d0c1]">{subtitle}</p> : null}
            <div className="mt-10 flex flex-wrap items-center gap-6">
              <Link
                href={`${base}/products`}
                className="group inline-flex h-12 items-center gap-3 border border-[var(--st-primary)] px-8 text-[10.5px] tracking-[0.3em] uppercase text-[var(--st-primary)] transition-colors hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)]"
              >
                {locale === 'ar' ? 'استكشف' : 'Explore'}
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
              <Link href={`${base}/page/about`} className="text-[10.5px] tracking-[0.3em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)]">
                {locale === 'ar' ? 'قصة الدار' : 'The house story'}
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    );
  },

  CategoryStrip({ locale, base, categories }) {
    if (!categories.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-6 py-20">
        <SectionHeading
          kicker={locale === 'ar' ? 'العوالم' : 'The worlds'}
          title={locale === 'ar' ? 'أقسام الدار' : 'House departments'}
        />
        <div className="grid gap-4 md:grid-cols-3">
          {categories.slice(0, 3).map((c, i) => (
            <Reveal key={c.id} delay={i * 90}>
              <Link href={`${base}/c/${c.slug}`} className="group relative block overflow-hidden">
                <ThemedImage
                  src={c.imageUrl}
                  alt={locale === 'ar' ? c.nameAr : c.nameEn}
                  className="aspect-[4/5] w-full md:aspect-[3/4]"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  imgClassName="st-cinematic transition-transform duration-[1.6s] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" aria-hidden />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5">
                  <div>
                    <p className="text-[9.5px] tracking-[0.3em] uppercase text-[var(--st-primary)]">0{i + 1}</p>
                    <p className="mt-1 font-[family-name:var(--st-font-display)] text-xl">{locale === 'ar' ? c.nameAr : c.nameEn}</p>
                  </div>
                  <ArrowRight className="size-4 text-[#ece6da] transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    );
  },

  ProductCard({ store, locale, base, product }) {
    const { current } = effectivePrice(product);
    return (
      <article className="group relative">
        <div className="relative overflow-hidden">
          <Link href={bestProductHref(base, product)} className="block">
            <ThemedImage
              src={product.images[0]}
              hoverSrc={product.images[1]}
              alt={pName(product, locale)}
              className="aspect-[3/4] w-full"
              sizes="(max-width: 768px) 50vw, 25vw"
              imgClassName="transition-transform duration-[1.4s] ease-out group-hover:scale-[1.05]"
            />
          </Link>
          <div className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-gradient-to-t from-black/80 to-transparent p-5 pt-14 transition-transform duration-500 group-hover:translate-y-0 md:block">
            <QuickViewButton
              slug={store.slug}
              locale={locale}
              product={product}
              base={base}
              currency={store.currency}
              className="border border-[var(--st-primary)]/60 px-4 py-2 text-[9.5px] tracking-[0.26em] uppercase text-[var(--st-primary)] transition-colors hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)]"
              label={locale === 'ar' ? 'نظرة سريعة' : 'Quick view'}
            />
          </div>
        </div>
        <div className="mt-4 space-y-1.5">
          <Link href={bestProductHref(base, product)} className="block font-[family-name:var(--st-font-display)] text-lg leading-snug transition-colors group-hover:text-[var(--st-primary)]">
            {pName(product, locale)}
          </Link>
          <div className="flex items-center justify-between">
            <span className="text-[11px] tracking-[0.18em] uppercase text-[var(--st-muted)]">
              {money(current, store.currency, locale)}
            </span>
            {product.stock > 0 ? (
              <AddToCartButton
                slug={store.slug}
                productId={product.id}
                label={locale === 'ar' ? 'أضف' : 'Add'}
                className="text-[9.5px] tracking-[0.24em] uppercase text-[var(--st-muted)] underline-offset-4 transition-colors hover:text-[var(--st-primary)] hover:underline"
              />
            ) : (
              <span className="text-[9.5px] tracking-[0.24em] uppercase text-[var(--st-muted)]">
                {locale === 'ar' ? 'نفد' : 'Sold out'}
              </span>
            )}
          </div>
        </div>
      </article>
    );
  },

  ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-6 py-20">
        <SectionHeading
          kicker={locale === 'ar' ? 'مختارات الدار' : 'House selections'}
          title={title}
          action={
            viewAllHref ? (
              <Link href={viewAllHref} className="text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)] hover:text-[var(--st-primary)]">
                {locale === 'ar' ? 'الكل' : 'All'}
              </Link>
            ) : undefined
          }
        />
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 80}>
              <obsidian.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
            </Reveal>
          ))}
        </div>
      </section>
    );
  },

  ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }) {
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
    return (
      <div className="pb-24">
        <div className="mx-auto grid max-w-6xl gap-0 px-0 md:grid-cols-2">
          <div className="relative">
            <ThemedImage
              src={product.images[0]}
              alt={name}
              className="aspect-[4/5] w-full md:sticky md:top-0 md:h-screen"
              sizes="(max-width: 768px) 100vw, 50vw"
              priority
              imgClassName="st-cinematic"
            />
          </div>
          <div className="flex flex-col justify-center px-6 py-12 md:px-12">
            <nav className="mb-8 flex flex-wrap items-center gap-2 text-[9.5px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
              <Link href={base} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? 'الرئيسية' : 'Home'}</Link>
              <span>/</span>
              {categoryName && categorySlug ? (
                <>
                  <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-primary)]">{categoryName}</Link>
                  <span>/</span>
                </>
              ) : null}
              <span className="text-[var(--st-fg)]">{name}</span>
            </nav>
            <h1 className="font-[family-name:var(--st-font-display)] text-4xl leading-[1.15] md:text-5xl">{name}</h1>
            {product.sku ? (
              <p className="mt-3 text-[9.5px] tracking-[0.3em] uppercase text-[var(--st-muted)]">Réf. {product.sku}</p>
            ) : null}
            <div className="my-8 h-px w-16 bg-[var(--st-primary)]/50" />
            <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
            <DeliveryInfo locale={locale} className="mt-10" />
            {description ? (
              <div className="mt-10">
                <h2 className="text-[9.5px] tracking-[0.3em] uppercase text-[var(--st-muted)]">
                  {locale === 'ar' ? 'الوصف' : 'Description'}
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-8 text-[#cfc7b8]">{description}</p>
              </div>
            ) : null}
          </div>
        </div>

        {product.images.length > 1 ? (
          <div className="mx-auto mt-16 grid max-w-6xl grid-cols-2 gap-3 px-6 md:grid-cols-4">
            {product.images.slice(1, 5).map((src, i) => (
              <ThemedImage key={src + i} src={src} alt={`${name} ${i + 2}`} className="aspect-square" sizes="25vw" />
            ))}
          </div>
        ) : null}

        {related.length > 0 ? (
          <section className="mx-auto mt-20 max-w-6xl px-6">
            <SectionHeading
              kicker={locale === 'ar' ? 'قد يروق لك' : 'You may also covet'}
              title={locale === 'ar' ? 'قطع مختارة' : 'Selected pieces'}
            />
            <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4">
              {related.map((p) => (
                <obsidian.ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
              ))}
            </div>
          </section>
        ) : null}

        <RecentlyViewed
          storeSlug={store.slug}
          base={base}
          locale={locale}
          currency={store.currency}
          className="mx-auto mt-20 max-w-6xl px-6"
        />
      </div>
    );
  },

  Footer({ store, locale, base, categories, pages }) {
    return (
      <footer className="border-t border-[var(--st-border)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-10">
          <p className="font-[family-name:var(--st-font-display)] text-lg tracking-[0.22em] uppercase">{store.name}</p>
          <nav className="flex flex-wrap items-center gap-6 text-[9.5px] tracking-[0.28em] uppercase text-[var(--st-muted)]">
            {categories.slice(0, 3).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-fg)]">{locale === 'ar' ? c.nameAr : c.nameEn}</Link>
            ))}
            {pages.map((p) => (
              <Link key={p.slug} href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-fg)]">{p.title}</Link>
            ))}
            <LanguageSwitch locale={locale} className="hover:text-[var(--st-fg)]" />
          </nav>
          <p className="text-[9.5px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
            © {new Date().getFullYear()} — {locale === 'ar' ? 'كل الحقوق محفوظة' : 'All rights reserved'}
          </p>
        </div>
      </footer>
    );
  },
};

export default obsidian;
