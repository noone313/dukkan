'use client';
import Link from 'next/link';
import { Menu, Search, ShoppingBag, User } from 'lucide-react';
import type { ThemeDefinition } from '../types';
import {
  AddToCartButton,
  CartCount,
  ImageBox,
  LanguageSwitch,
  bestProductHref,
  effectivePrice,
  money,
  pName,
} from '../shared';

const t = 'transition-colors hover:text-[var(--st-primary)]';

const minimal: ThemeDefinition = {
  id: 'minimal',
  name: 'Minimal',
  tokens: {
    bg: '#ffffff',
    fg: '#111827',
    muted: '#6b7280',
    card: '#ffffff',
    border: '#e5e7eb',
    primary: '#111827',
    primaryFg: '#ffffff',
    accent: '#0d9488',
    radius: '0.375rem',
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="bg-[var(--st-fg)] px-4 py-2 text-center text-[11px] font-medium tracking-widest text-[var(--st-bg)] uppercase">
        {text}
      </div>
    );
  },

  Header({ store, locale, base, categories }) {
    return (
      <header className="border-b border-[var(--st-border)] bg-[var(--st-bg)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4">
          <div className="flex items-center gap-8">
            <Link href={base || '/'} className="flex items-center gap-2">
              {store.logoUrl ? (
                <ImageBox src={store.logoUrl} alt={store.name} className="size-8 overflow-hidden rounded" />
              ) : null}
              <span className="text-sm font-semibold tracking-[0.25em] uppercase">{store.name}</span>
            </Link>
            <nav className="hidden items-center gap-6 text-xs tracking-wide uppercase md:flex">
              {categories.slice(0, 5).map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} className={t}>
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <form action={`${base}/search`} className="hidden items-center gap-2 border-b border-[var(--st-border)] pb-0.5 md:flex">
              <Search className="size-3.5 text-[var(--st-muted)]" />
              <input
                name="q"
                placeholder={locale === 'ar' ? 'ابحث…' : 'Search…'}
                className="w-32 bg-transparent text-xs outline-none placeholder:text-[var(--st-muted)]"
              />
            </form>
            <LanguageSwitch locale={locale} className="text-xs text-[var(--st-muted)] hover:text-[var(--st-primary)]" />
            <Link href={`${base}/account`} aria-label="Account" className={t}>
              <User className="size-4" />
            </Link>
            <Link href={`${base}/cart`} aria-label="Cart" className={`relative ${t}`}>
              <ShoppingBag className="size-4" />
              <CartCount
                slug={store.slug}
                className="absolute -end-2 -top-2 flex size-4 items-center justify-center rounded-full bg-[var(--st-primary)] text-[9px] font-bold text-[var(--st-primary-fg)]"
              />
            </Link>
            <details className="relative md:hidden">
              <summary className="flex cursor-pointer list-none items-center">
                <Menu className="size-5" />
              </summary>
              <nav className="absolute end-0 top-8 z-20 flex w-48 flex-col gap-3 rounded-md border border-[var(--st-border)] bg-[var(--st-card)] p-4 text-sm shadow-lg">
                {categories.map((c) => (
                  <Link key={c.id} href={`${base}/c/${c.slug}`}>
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </Link>
                ))}
              </nav>
            </details>
          </div>
        </div>
      </header>
    );
  },

  Hero({ store, locale, base }) {
    const title = locale === 'ar' ? store.heroTitleAr : store.heroTitleEn;
    const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
    return (
      <section className="border-b border-[var(--st-border)]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <p className="mb-4 text-[11px] tracking-[0.3em] text-[var(--st-muted)] uppercase">{store.name}</p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">{title}</h1>
            {subtitle && <p className="mt-4 max-w-md text-sm leading-7 text-[var(--st-muted)]">{subtitle}</p>}
            <Link
              href={`${base}/products`}
              className="mt-8 inline-flex h-11 items-center rounded-[var(--st-radius)] bg-[var(--st-fg)] px-8 text-xs font-medium tracking-[0.2em] text-[var(--st-bg)] uppercase transition-opacity hover:opacity-80"
            >
              {locale === 'ar' ? 'تسوق الآن' : 'Shop now'}
            </Link>
          </div>
          <ImageBox
            src={store.heroImageUrl}
            alt={store.name}
            className="aspect-[4/3] w-full overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-border)]"
          />
        </div>
      </section>
    );
  },

  CategoryStrip({ locale, base, categories }) {
    if (!categories.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.slice(0, 4).map((c) => (
            <Link key={c.id} href={`${base}/c/${c.slug}`} className="group">
              <ImageBox
                src={c.imageUrl}
                alt={locale === 'ar' ? c.nameAr : c.nameEn}
                className="aspect-square w-full overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-border)] transition-opacity group-hover:opacity-85"
              />
              <p className={`mt-3 text-center text-xs tracking-[0.15em] uppercase ${t}`}>
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </p>
            </Link>
          ))}
        </div>
      </section>
    );
  },

  ProductCard({ store, locale, base, product }) {
    const { current, original } = effectivePrice(product);
    return (
      <div className="group">
        <Link href={bestProductHref(base, product)}>
          <ImageBox
            src={product.images[0]}
            alt={pName(product, locale)}
            className="aspect-square w-full overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-border)] transition-opacity group-hover:opacity-90"
          />
        </Link>
        <div className="mt-3 flex items-start justify-between gap-2">
          <div>
            <Link href={bestProductHref(base, product)} className={`text-sm font-medium ${t}`}>
              {pName(product, locale)}
            </Link>
            <div className="mt-1 flex items-baseline gap-2 text-sm">
              <span className={original ? 'text-[var(--st-primary)]' : ''}>
                {money(current, store.currency, locale)}
              </span>
              {original && (
                <span className="text-xs text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span>
              )}
            </div>
          </div>
        </div>
        <AddToCartButton
          slug={store.slug}
          productId={product.id}
          disabled={product.stock <= 0}
          label={product.stock > 0 ? (locale === 'ar' ? 'أضف للسلة' : 'Add to cart') : locale === 'ar' ? 'نفد المخزون' : 'Sold out'}
          className="mt-2 w-full border border-[var(--st-border)] py-2 text-xs tracking-wide uppercase transition-colors hover:border-[var(--st-fg)] disabled:opacity-40"
        />
      </div>
    );
  },

  ProductGridSection({ store, locale, base, products, title, subtitle, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
            {subtitle && <p className="mt-1 text-xs text-[var(--st-muted)]">{subtitle}</p>}
          </div>
          {viewAllHref && (
            <Link href={viewAllHref} className={`text-xs tracking-[0.15em] uppercase ${t}`}>
              {locale === 'ar' ? 'عرض الكل' : 'View all'}
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
          {products.map((p) => (
            <minimal.ProductCard key={p.id} store={store} locale={locale} base={base} categories={[]} product={p} />
          ))}
        </div>
      </section>
    );
  },

  Footer({ store, locale, base, pages }) {
    return (
      <footer className="border-t border-[var(--st-border)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 text-sm md:grid-cols-3">
          <div>
            <p className="text-sm font-semibold tracking-[0.25em] uppercase">{store.name}</p>
            {store.contactPhone && <p className="mt-3 text-xs text-[var(--st-muted)]">{store.contactPhone}</p>}
            {store.contactEmail && <p className="mt-1 text-xs text-[var(--st-muted)]">{store.contactEmail}</p>}
          </div>
          <div>
            <p className="mb-3 text-[11px] tracking-[0.2em] text-[var(--st-muted)] uppercase">{locale === 'ar' ? 'صفحات' : 'Pages'}</p>
            <ul className="space-y-2 text-xs">
              {pages.map((p) => (
                <li key={p.slug}>
                  <Link href={`${base}/page/${p.slug}`} className={t}>
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="md:text-end">
            <LanguageSwitch locale={locale} className="text-xs text-[var(--st-muted)] hover:text-[var(--st-primary)]" />
            <p className="mt-6 text-[10px] text-[var(--st-muted)]">
              Powered by Dukkan · {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </footer>
    );
  },
};

export default minimal;
